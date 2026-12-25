Attribute VB_Name = "EMB3741_Fix_v9b"
Option Explicit
' =====================================================================
' EMB3741 v9b - SolidWorks 2025 VBA macro (ASCII only)
'   Sub FIX_v9b : works in WORKDIR (the live v9 folder) and SAVES there.
'     1. C14 removed (Team 2026-12-23): SUPPRESS the 4 screw features
'        C14_M3_1_H/_S, C14_M3_2_H/_S in 27_Fasteners_Fixed (not deleted)
'     2. E-Stop removed: copies 17_Bottom_Service_Door.SLDPRT from the
'        shared 12-14 folder into WORKDIR as 17_Bottom_Service_Door_v9b.SLDPRT
'        (shared file is NOT touched), logs every feature of the copy,
'        SUPPRESSES Boss-Extrude4/5/6 (E-Stop per review 2026-12-22) and
'        replaces the door in the assembly with the copy (mates re-attached)
'     3. interference check of the whole assembly (sub-assemblies as one
'        component), every interfering pair + volume written to the log
'     4. saves the assembly
'   Everything is reversible: Unsuppress the features, or replace the door
'   component back with the 12-14 file.
' =====================================================================
Const WORKDIR As String = "C:\Users\User\Desktop\WORK\12-69\12-17\02_SolidWorks_v9_Drawers\"
Const ASM_FILE As String = "BAILIDA_EMB3741_NewSystem_Assembly.SLDASM"
Const DOOR_SRC As String = "C:\Users\User\Desktop\WORK\12-69\12-14\3D_SolidWorks\17_Bottom_Service_Door.SLDPRT"
Const DOOR_NEW As String = "17_Bottom_Service_Door_v9b.SLDPRT"
Const FAST_FILE As String = "27_Fasteners_Fixed.SLDPRT"

Dim swApp As SldWorks.SldWorks
Dim logPath As String
Dim stage As String
Dim nErr As Long

Private Sub InitLog(ByVal p As String)
    Dim fh As Integer
    logPath = p
    fh = FreeFile
    Open logPath For Output As #fh
    Close #fh
End Sub

Private Sub LogLine(ByVal s As String)
    Dim fh As Integer
    fh = FreeFile
    Open logPath For Append As #fh
    Print #fh, s
    Close #fh
End Sub

Private Function MM(ByVal v As Double) As String
    MM = Replace(Format(v * 1000#, "0.00"), ",", ".")
End Function

' union box of a feature's faces (part frame, mm) + cylinder radii found
Private Function FeatGeo(f As SldWorks.Feature) As String
    Dim v As Variant, i As Long, b As Variant, lo(2) As Double, hi(2) As Double, k As Integer, s As String, cyl As String
    Dim fc As SldWorks.Face2, sf As SldWorks.Surface, p As Variant
    v = f.GetFaces
    If Not IsArray(v) Then FeatGeo = "faces=0": Exit Function
    For k = 0 To 2: lo(k) = 1E+30: hi(k) = -1E+30: Next k
    For i = 0 To UBound(v)
        Set fc = v(i)
        b = fc.GetBox
        For k = 0 To 2
            If b(k) < lo(k) Then lo(k) = b(k)
            If b(k + 3) > hi(k) Then hi(k) = b(k + 3)
        Next k
        Set sf = fc.GetSurface
        If sf.IsCylinder Then
            p = sf.CylinderParams
            If InStr(cyl, "r" & MM(CDbl(p(6)))) = 0 Then cyl = cyl & "r" & MM(CDbl(p(6))) & " "
        End If
    Next i
    s = "faces=" & (UBound(v) + 1) & ";box=" & MM(lo(0)) & "," & MM(lo(1)) & "," & MM(lo(2)) & ".." & MM(hi(0)) & "," & MM(hi(1)) & "," & MM(hi(2))
    If cyl <> "" Then s = s & ";cyl=" & Trim(cyl)
    FeatGeo = s
End Function

Private Function SuppressByNames(doc As SldWorks.ModelDoc2, names As Variant) As Long
    Dim i As Long, f As SldWorks.Feature, n As Long, ok As Boolean
    doc.ClearSelection2 True
    For i = 0 To UBound(names)
        Set f = doc.FeatureByName(CStr(names(i)))
        If f Is Nothing Then
            LogLine "NOT_FOUND;" & names(i)
        Else
            LogLine "TO_SUPPRESS;" & names(i) & ";" & f.GetTypeName2 & ";" & FeatGeo(f)
            ok = f.Select2(True, 0)
            If ok <> False Then n = n + 1
        End If
    Next i
    If n > 0 Then doc.EditSuppress2
    doc.ClearSelection2 True
    SuppressByNames = n
End Function

Sub FIX_v9b()
    Dim e As Long, w As Long, i As Long, ok As Boolean, n As Long
    Set swApp = Application.SldWorks
    InitLog WORKDIR & "FIX_report_v9b.txt"
    nErr = 0
    LogLine "SW_REVISION=" & swApp.RevisionNumber
    LogLine "WORKDIR=" & WORKDIR
    On Error GoTo EH

    ' --- 1. C14 screws
    stage = "c14": LogLine "STAGE;c14"
    Dim fp As SldWorks.ModelDoc2
    Set fp = swApp.OpenDoc6(WORKDIR & FAST_FILE, swDocPART, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_FASTENERS errors=" & e & " warnings=" & w
    If Not fp Is Nothing Then
        swApp.ActivateDoc3 fp.GetTitle, False, swDontRebuildActiveDoc, e
        n = SuppressByNames(fp, Array("C14_M3_1_H", "C14_M3_1_S", "C14_M3_2_H", "C14_M3_2_S"))
        LogLine "C14_SUPPRESSED=" & n & " (want 4)"
        fp.ForceRebuild3 False
        ok = fp.Save3(swSaveAsOptions_Silent, e, w)
        LogLine "FASTENERS_SAVE=" & (ok <> False) & " errors=" & e
    End If

    ' --- 2. door copy without E-Stop
    stage = "door": LogLine "STAGE;door"
    If Dir(WORKDIR & DOOR_NEW) = "" Then
        FileCopy DOOR_SRC, WORKDIR & DOOR_NEW
        LogLine "DOOR_COPIED=" & WORKDIR & DOOR_NEW
    Else
        LogLine "DOOR_COPY_EXISTS=" & WORKDIR & DOOR_NEW
    End If
    Dim dp As SldWorks.ModelDoc2, f As SldWorks.Feature
    Set dp = swApp.OpenDoc6(WORKDIR & DOOR_NEW, swDocPART, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_DOOR_COPY errors=" & e & " warnings=" & w
    If Not dp Is Nothing Then
        swApp.ActivateDoc3 dp.GetTitle, False, swDontRebuildActiveDoc, e
        Set f = dp.FirstFeature
        Do While Not f Is Nothing
            Select Case f.GetTypeName2
                Case "Extrusion", "Boss", "Cut", "Revolution", "Fillet", "Chamfer", "BossThin", "CutThin", "Sweep", "Loft", "HoleWzd", "LPattern", "CirPattern", "MirrorPattern"
                    LogLine "DOOR_FEAT;" & f.Name & ";" & f.GetTypeName2 & ";sup=" & f.IsSuppressed & ";" & FeatGeo(f)
                Case Else
                    LogLine "DOOR_FEAT;" & f.Name & ";" & f.GetTypeName2 & ";sup=" & f.IsSuppressed
            End Select
            Set f = f.GetNextFeature
        Loop
        n = SuppressByNames(dp, Array("Boss-Extrude4", "Boss-Extrude5", "Boss-Extrude6"))
        LogLine "ESTOP_SUPPRESSED=" & n & " (want 3)"
        dp.ForceRebuild3 False
        ok = dp.Save3(swSaveAsOptions_Silent, e, w)
        LogLine "DOOR_SAVE=" & (ok <> False) & " errors=" & e
    End If

    ' --- 3. assembly: replace door, interference, save
    stage = "asm": LogLine "STAGE;asm"
    Dim ad As SldWorks.ModelDoc2, aa As SldWorks.AssemblyDoc, c As SldWorks.Component2
    Set ad = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_ASM errors=" & e & " warnings=" & w
    If ad Is Nothing Then LogLine "FATAL": Exit Sub
    swApp.ActivateDoc3 ad.GetTitle, False, swDontRebuildActiveDoc, e
    Set aa = ad
    aa.ResolveAllLightWeightComponents False
    Set c = aa.GetComponentByName("17_Bottom_Service_Door-1")
    If c Is Nothing Then
        LogLine "DOOR_COMP_NOT_FOUND"
    Else
        LogLine "DOOR_BEFORE;" & c.GetPathName
        If InStr(c.GetPathName, DOOR_NEW) = 0 Then
            ad.ClearSelection2 True
            c.Select4 False, Nothing, False
            ok = aa.ReplaceComponents2(WORKDIR & DOOR_NEW, "", False, swReplaceComponentsConfiguration_MatchName, True)
            LogLine "DOOR_REPLACED=" & (ok <> False)
        End If
        ad.ForceRebuild3 False
    End If
    ' report mate errors after replace
    Dim mf As SldWorks.Feature, sf As SldWorks.Feature, ec As Long, wa As Boolean
    Set mf = ad.FirstFeature
    Do While Not mf Is Nothing
        If mf.GetTypeName2 = "MateGroup" Then
            Set sf = mf.GetFirstSubFeature
            Do While Not sf Is Nothing
                ec = sf.GetErrorCode2(wa)
                If ec <> 0 Then LogLine "MATE_ERROR;" & sf.Name & ";code=" & ec & ";warning=" & wa
                Set sf = sf.GetNextSubFeature
            Loop
        End If
        Set mf = mf.GetNextFeature
    Loop
    Dim comps As Variant
    comps = aa.GetComponents(True)
    For i = 0 To UBound(comps)
        Set c = comps(i)
        If InStr(c.Name2, "17_Bottom_Service_Door") = 1 Then LogLine "DOOR_AFTER;" & c.Name2 & ";" & c.GetPathName
    Next i

    stage = "interference": LogLine "STAGE;interference"
    Dim idm As Object, vInt As Variant, itf As Object, vc As Variant, k As Long, s As String
    Set idm = aa.InterferenceDetectionManager
    idm.TreatCoincidenceAsInterference = False
    idm.TreatSubAssembliesAsComponents = True
    idm.IncludeMultibodyPartInterferences = False
    idm.MakeInterferingPartsTransparent = False
    idm.CreateFastenersFolder = False
    idm.IgnoreHiddenBodies = True
    idm.ShowIgnoredInterferences = False
    idm.UseTransform = True
    vInt = idm.GetInterferences
    LogLine "INTERFERENCES=" & idm.GetInterferenceCount
    If IsArray(vInt) Then
        For i = 0 To UBound(vInt)
            Set itf = vInt(i)
            vc = itf.Components
            s = "INT;" & Format(itf.Volume * 1000000000#, "0.0") & "mm3"
            If IsArray(vc) Then
                For k = 0 To UBound(vc)
                    s = s & ";" & vc(k).Name2
                Next k
            End If
            LogLine s
        Next i
    End If
    idm.Done

    stage = "save": LogLine "STAGE;save"
    ad.ShowNamedView2 "*Isometric", 7
    ad.ViewZoomtofit2
    If nErr = 0 Then
        ok = ad.Save3(swSaveAsOptions_Silent, e, w)
        LogLine "ASM_SAVE=" & (ok <> False) & " errors=" & e & " warnings=" & w
    Else
        LogLine "ASM_NOT_SAVED because ERR_COUNT=" & nErr
    End If
    LogLine "ERR_COUNT=" & nErr
    LogLine "FIX_DONE"
    Exit Sub
EH:
    nErr = nErr + 1
    LogLine "ERR;" & stage & ";" & Err.Number & ";" & Err.Description
    Resume Next
End Sub
