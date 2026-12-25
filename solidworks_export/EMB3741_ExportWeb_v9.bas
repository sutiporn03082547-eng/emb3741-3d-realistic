Attribute VB_Name = "EMB3741_ExportWeb_v9"
Option Explicit
' =====================================================================
' EMB3741 Export for Web 3D - SolidWorks 2025 VBA macro (ASCII only)
'   Sub EXPORT_WEB : READ-ONLY on the design. Opens the assembly in WORKDIR,
'                    exports every unique part (per configuration) as a
'                    binary STL in PART coordinates (mm, not translated),
'                    and writes web_export\components.csv with every
'                    component instance: transform, color, visibility.
'                    Nothing is saved back to any SLDPRT / SLDASM.
' The web viewer loads the STL files and places each instance with its
' exact SolidWorks transform, so the web model matches SolidWorks 1:1.
' =====================================================================
Const WORKDIR As String = "C:\Users\User\Desktop\WORK\12-69\12-17\02_SolidWorks_v9_Drawers\"
Const ASM_FILE As String = "BAILIDA_EMB3741_NewSystem_Assembly.SLDASM"
Const HARNESS_FILE As String = "19_Wire_Harness_Routing.SLDPRT"   ' wires are drawn from WIRING_PATHS file instead
Const OUT_SUB As String = "web_export\"

Dim swApp As SldWorks.SldWorks
Dim fLog As Integer

Private Function N6(ByVal v As Double) As String
    N6 = Replace(Format(v, "0.000000"), ",", ".")
End Function

Private Function SafeName(ByVal s As String) As String
    Dim i As Long, ch As String, r As String
    For i = 1 To Len(s)
        ch = Mid$(s, i, 1)
        If ch Like "[A-Za-z0-9_-]" Then r = r & ch Else r = r & "_"
    Next i
    SafeName = r
End Function

Private Function BaseName(ByVal p As String) As String
    Dim k As Long
    k = InStrRev(p, "\")
    If k > 0 Then p = Mid$(p, k + 1)
    k = InStrRev(p, ".")
    If k > 0 Then p = Left$(p, k - 1)
    BaseName = p
End Function

Private Function ColorStr(c As SldWorks.Component2, doc As SldWorks.ModelDoc2) As String
    Dim mp As Variant
    On Error Resume Next
    mp = c.GetMaterialPropertyValues2(swThisConfiguration, Nothing)
    On Error GoTo 0
    If IsArray(mp) Then
        If mp(0) >= 0 Then ColorStr = N6(mp(0)) & ";" & N6(mp(1)) & ";" & N6(mp(2)) & ";" & N6(mp(7)) & ";COMP": Exit Function
    End If
    If Not doc Is Nothing Then
        mp = doc.MaterialPropertyValues
        If IsArray(mp) Then
            If mp(0) >= 0 Then ColorStr = N6(mp(0)) & ";" & N6(mp(1)) & ";" & N6(mp(2)) & ";" & N6(mp(7)) & ";PART": Exit Function
        End If
    End If
    ColorStr = "-1;-1;-1;0;NONE"
End Function

Sub EXPORT_WEB()
    Dim e As Long, w As Long, i As Long, k As Integer, s As String, t0 As Single
    t0 = Timer
    Set swApp = Application.SldWorks
    Dim outDir As String
    outDir = WORKDIR & OUT_SUB
    If Dir(outDir, vbDirectory) = "" Then MkDir outDir
    If Dir(outDir & "stl", vbDirectory) = "" Then MkDir outDir & "stl"

    fLog = FreeFile
    Open outDir & "components.csv" For Output As #fLog
    Print #fLog, "# EMB3741 web export | SW_REVISION=" & swApp.RevisionNumber & " | units: STL mm (part frame), T in meters"
    Print #fLog, "#C;name;stl;partfile;config;suppressed;visible;R0;R1;R2;R3;R4;R5;R6;R7;R8;TX;TY;TZ;scale;r;g;b;transp;colorsrc"

    ' STL options: binary, millimetres, keep part origin (no move to positive space)
    swApp.SetUserPreferenceToggle swSTLBinaryFormat, True
    swApp.SetUserPreferenceToggle swSTLComponentsIntoOneFile, True
    swApp.SetUserPreferenceToggle swSTLDontTranslateToPositive, True
    swApp.SetUserPreferenceIntegerValue swExportStlUnits, swMM
    swApp.SetUserPreferenceIntegerValue swSTLQuality, swSTLQuality_Fine

    Dim asmDoc As SldWorks.ModelDoc2, asm As SldWorks.AssemblyDoc
    Set asmDoc = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    Print #fLog, "#OPEN_ASM errors=" & e & " warnings=" & w
    If asmDoc Is Nothing Then Print #fLog, "#FATAL cannot open assembly": Close #fLog: Exit Sub
    Set asm = asmDoc
    asm.ResolveAllLightWeightComponents False

    Dim done As Object, toExp As Object
    Set done = CreateObject("Scripting.Dictionary")
    Set toExp = CreateObject("Scripting.Dictionary")
    Dim comps As Variant, c As SldWorks.Component2, doc As SldWorks.ModelDoc2, t As Variant
    Dim cfg As String, key As String, stlName As String, okS As Boolean, nExp As Long, nFail As Long, nInst As Long
    ' --- pass 1: list instances (CSV) and collect unique part+config to export
    comps = asm.GetComponents(False)
    If IsArray(comps) Then
        For i = 0 To UBound(comps)
            Set c = comps(i)
            Set doc = c.GetModelDoc2
            If doc Is Nothing Then GoTo NextComp
            If doc.GetType <> swDocPART Then GoTo NextComp
            cfg = c.ReferencedConfiguration
            key = LCase$(c.GetPathName) & "|" & cfg
            If UCase$(BaseName(c.GetPathName)) = UCase$(BaseName(HARNESS_FILE)) Then
                stlName = "HARNESS_FROM_PATHS"
            ElseIf done.Exists(key) Then
                stlName = done(key)
            Else
                stlName = SafeName(BaseName(c.GetPathName)) & "__" & SafeName(cfg) & ".stl"
                done.Add key, stlName
                If Not c.IsSuppressed Then toExp.Add key, c.GetPathName & "|" & cfg & "|" & stlName
            End If
            s = "C;" & c.Name2 & ";" & stlName & ";" & BaseName(c.GetPathName) & ";" & cfg & ";" & c.IsSuppressed & ";" & c.Visible
            t = c.Transform2.ArrayData
            For k = 0 To 12: s = s & ";" & N6(CDbl(t(k))): Next k
            s = s & ";" & ColorStr(c, doc)
            Print #fLog, s
            nInst = nInst + 1
NextComp:
        Next i
    End If

    ' --- pass 2: open each PART on its own, make it the ACTIVE document, export ONE STL, close it
    Dim keys As Variant, parts() As String, pd As SldWorks.ModelDoc2, act As SldWorks.ModelDoc2, ae As Long
    keys = toExp.Keys
    For i = 0 To toExp.Count - 1
        parts = Split(toExp(keys(i)), "|")
        Set pd = swApp.OpenDoc6(parts(0), swDocPART, swOpenDocOptions_Silent, parts(1), e, w)
        If pd Is Nothing Then
            Print #fLog, "#EXPORT_FAIL;" & parts(2) & ";cannot open part"
            nFail = nFail + 1
        Else
            Set act = swApp.ActivateDoc3(pd.GetTitle, False, swDontRebuildActiveDoc, ae)
            Set act = swApp.ActiveDoc
            If act Is Nothing Then
                Print #fLog, "#EXPORT_FAIL;" & parts(2) & ";no active doc": nFail = nFail + 1
            ElseIf act.GetType <> swDocPART Or LCase$(act.GetPathName) <> LCase$(pd.GetPathName) Then
                Print #fLog, "#EXPORT_FAIL;" & parts(2) & ";active doc is not this part: " & act.GetTitle: nFail = nFail + 1
            Else
                pd.ShowConfiguration2 parts(1)
                okS = pd.Extension.SaveAs(outDir & "stl\" & parts(2), swSaveAsCurrentVersion, swSaveAsOptions_Silent + swSaveAsOptions_Copy, Nothing, e, w)
                If okS And Dir(outDir & "stl\" & parts(2)) <> "" Then
                    nExp = nExp + 1
                    Print #fLog, "#EXPORT_OK;" & parts(2) & ";bytes=" & FileLen(outDir & "stl\" & parts(2))
                Else
                    nFail = nFail + 1
                    Print #fLog, "#EXPORT_FAIL;" & parts(2) & ";saveas e=" & e & " w=" & w
                End If
            End If
            swApp.CloseDoc pd.GetTitle
        End If
    Next i
    Print #fLog, "#INSTANCES=" & nInst & " STL_EXPORTED=" & nExp & " STL_FAILED=" & nFail & " SECONDS=" & Format(Timer - t0, "0.0")
    Print #fLog, "#EXPORT_DONE"
    Close #fLog
    ' do NOT save the assembly or parts
End Sub
