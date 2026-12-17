Attribute VB_Name = "EMB3741_Wiring_v8"
Option Explicit
' =====================================================================
' EMB3741 Wiring v8c -  SolidWorks 2025 VBA macro (ASCII only) - paths from v7 positions
'   Sub CHECK_v8 : read-only. Writes CHECK_report_v8.txt (component boxes,
'                  harness feature list, sweep/extrude API self-test).
'   Sub BUILD_v8 : edits 19_Wire_Harness_Routing.SLDPRT in WORKDIR (a COPY):
'                  suppresses old harness features (reversible), builds every
'                  wire from WIRING_PATHS_v8.txt as a circular-profile sweep
'                  named by its wire ID, plus 12-pin plug housings.
' Works with any SolidWorks edition (no Routing add-in needed).
' =====================================================================
Const WORKDIR As String = "C:\Users\User\Desktop\WORK\12-69\12-17\01_SolidWorks_Wiring_v8\"
Const ASM_FILE As String = "BAILIDA_EMB3741_NewSystem_Assembly.SLDASM"
Const HARNESS_FILE As String = "19_Wire_Harness_Routing.SLDPRT"
Const PATHS_FILE As String = "WIRING_PATHS_v8.txt"

Dim swApp As SldWorks.SldWorks
Dim fLog As Integer

Private Sub LogLine(ByVal s As String)
    Print #fLog, s
End Sub

Private Function MM(ByVal v As Double) As String
    MM = Replace(Format(v * 1000#, "0.00"), ",", ".")
End Function

Private Function FrontPlane(doc As SldWorks.ModelDoc2) As SldWorks.Feature
    Dim f As SldWorks.Feature
    Set f = doc.FirstFeature
    Do While Not f Is Nothing
        If f.GetTypeName2 = "RefPlane" Then Set FrontPlane = f: Exit Function
        Set f = f.GetNextFeature
    Loop
End Function

Private Sub Colorize(f As SldWorks.Feature, ByVal r As Double, ByVal g As Double, ByVal b As Double, ByVal transp As Double)
    Dim mp(8) As Double
    mp(0) = r / 255#: mp(1) = g / 255#: mp(2) = b / 255#
    mp(3) = 1: mp(4) = 1: mp(5) = 0.5: mp(6) = 0.4: mp(7) = transp: mp(8) = 0
    On Error Resume Next
    f.SetMaterialPropertyValues2 mp, swThisConfiguration, Empty
    On Error GoTo 0
End Sub

' pts = flat array of x,y,z in METERS
Private Function MakeWire(doc As SldWorks.ModelDoc2, ByVal id As String, pts() As Double, ByVal dia As Double, _
                          ByVal r As Double, ByVal g As Double, ByVal b As Double, ByVal transp As Double) As String
    Dim sm As SldWorks.SketchManager: Set sm = doc.SketchManager
    Dim fm As SldWorks.FeatureManager: Set fm = doc.FeatureManager
    Dim seg As Object, skF As SldWorks.Feature, f As SldWorks.Feature
    Dim sd As Object, n As Long
    n = (UBound(pts) + 1) \ 3
    doc.ClearSelection2 True
    sm.Insert3DSketch True
    sm.AddToDB = True
    If n = 2 Then
        Set seg = sm.CreateLine(pts(0), pts(1), pts(2), pts(3), pts(4), pts(5))
    Else
        Set seg = sm.CreateSpline2((pts), False)
    End If
    sm.AddToDB = False
    sm.Insert3DSketch True
    If seg Is Nothing Then MakeWire = "FAIL_SKETCH": Exit Function
    Set skF = doc.Extension.GetLastFeatureAdded
    On Error Resume Next
    skF.Name = "P_" & id
    On Error GoTo 0
    doc.ClearSelection2 True
    skF.Select2 False, 4
    Set sd = fm.CreateDefinition(swFmSweep)
    sd.CircularProfile = True
    sd.CircularProfileDiameter = dia
    On Error Resume Next
    sd.Merge = False
    On Error GoTo 0
    Set f = fm.CreateFeature(sd)
    If f Is Nothing Then
        doc.ClearSelection2 True
        Set sd = fm.CreateDefinition(swFmSweep)
        sd.CircularProfile = True
        sd.CircularProfileDiameter = dia
        On Error Resume Next
        sd.Path = skF
        sd.Merge = False
        On Error GoTo 0
        Set f = fm.CreateFeature(sd)
        If f Is Nothing Then MakeWire = "FAIL_SWEEP": Exit Function
        MakeWire = "OK_PATHPROP"
    Else
        MakeWire = "OK_MARK4"
    End If
    On Error Resume Next
    f.Name = id
    On Error GoTo 0
    Colorize f, r, g, b, transp
End Function

' lo/hi in METERS (axis-aligned box: sketch on Front Plane = XY, extrude along +Z)
Private Function MakeBox(doc As SldWorks.ModelDoc2, ByVal id As String, lo() As Double, hi() As Double, _
                         ByVal r As Double, ByVal g As Double, ByVal b As Double) As String
    Dim sm As SldWorks.SketchManager: Set sm = doc.SketchManager
    Dim fm As SldWorks.FeatureManager: Set fm = doc.FeatureManager
    Dim skF As SldWorks.Feature, f As SldWorks.Feature, fp As SldWorks.Feature
    Dim t0 As Long, off As Double, flipOff As Boolean
    Set fp = FrontPlane(doc)
    If fp Is Nothing Then MakeBox = "FAIL_NOPLANE": Exit Function
    doc.ClearSelection2 True
    fp.Select2 False, 0
    sm.InsertSketch True
    sm.AddToDB = True
    sm.CreateCornerRectangle lo(0), lo(1), 0, hi(0), hi(1), 0
    sm.AddToDB = False
    sm.InsertSketch True
    Set skF = doc.Extension.GetLastFeatureAdded
    On Error Resume Next
    skF.Name = "K_" & id
    On Error GoTo 0
    doc.ClearSelection2 True
    skF.Select2 False, 0
    If Abs(lo(2)) < 0.000001 Then
        t0 = swStartSketchPlane: off = 0: flipOff = False
    Else
        t0 = swStartOffset: off = Abs(lo(2)): flipOff = (lo(2) < 0)
    End If
    Set f = fm.FeatureExtrusion3(True, False, False, swEndCondBlind, 0, hi(2) - lo(2), 0, False, False, False, False, _
                                 0, 0, False, False, False, False, False, True, True, t0, off, flipOff)
    If f Is Nothing Then MakeBox = "FAIL_EXTRUDE": Exit Function
    On Error Resume Next
    f.Name = id
    On Error GoTo 0
    Colorize f, r, g, b, 0
    MakeBox = "OK"
End Function

Private Function LastBodyBox(doc As SldWorks.ModelDoc2) As String
    ' returns the boxes of ALL solid bodies: [body1] ... [bodyN]
    Dim pd As SldWorks.PartDoc, bodies As Variant, bx As Variant, k As Integer, i As Long, s As String
    Set pd = doc
    bodies = pd.GetBodies2(swSolidBody, False)
    If Not IsArray(bodies) Then LastBodyBox = "none": Exit Function
    For i = 0 To UBound(bodies)
        bx = bodies(i).GetBodyBox
        s = s & "["
        For k = 0 To 5: s = s & MM(CDbl(bx(k))) & IIf(k < 5, ";", ""): Next k
        s = s & "] "
    Next i
    LastBodyBox = s
End Function

' ============================== CHECK ==============================
Sub CHECK_v8()
    Dim e As Long, w As Long, i As Long, k As Integer, s As String
    Set swApp = Application.SldWorks
    fLog = FreeFile
    Open WORKDIR & "CHECK_report_v8.txt" For Output As #fLog
    LogLine "SW_REVISION=" & swApp.RevisionNumber
    LogLine "WORKDIR=" & WORKDIR

    ' --- 1. assembly components
    Dim asmDoc As SldWorks.ModelDoc2, asm As SldWorks.AssemblyDoc
    Set asmDoc = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_ASM errors=" & e & " warnings=" & w
    If asmDoc Is Nothing Then LogLine "FATAL: cannot open assembly": Close #fLog: Exit Sub
    LogLine "ASM_LENGTH_UNIT=" & asmDoc.Extension.GetUserPreferenceInteger(swUnitsLinear, swDetailingNoOptionSpecified)
    Set asm = asmDoc
    asm.ResolveAllLightWeightComponents False
    Dim comps As Variant, c As SldWorks.Component2, t As Variant, bx As Variant
    comps = asm.GetComponents(False)
    If IsArray(comps) Then
        LogLine "COMPONENTS=" & (UBound(comps) + 1)
        LogLine "#C;name;file;suppressed;TX;TY;TZ;R11..R33;BOX xmin;ymin;zmin;xmax;ymax;zmax (mm, assembly frame)"
        For i = 0 To UBound(comps)
            Set c = comps(i)
            s = "C;" & c.Name2 & ";" & c.GetPathName & ";" & c.IsSuppressed
            If Not c.Transform2 Is Nothing Then
                t = c.Transform2.ArrayData
                s = s & ";" & MM(t(9)) & ";" & MM(t(10)) & ";" & MM(t(11))
                For k = 0 To 8: s = s & ";" & Replace(Format(t(k), "0.0000"), ",", "."): Next k
            End If
            bx = c.GetBox(False, False)
            If IsArray(bx) Then
                For k = 0 To 5: s = s & ";" & MM(CDbl(bx(k))): Next k
            End If
            LogLine s
            ' bodies of multi-body parts (raw part-frame boxes)
            Dim bodies As Variant, bi As Long, bb As Variant, info As Variant
            bodies = c.GetBodies3(swSolidBody, info)
            If IsArray(bodies) Then
                If UBound(bodies) >= 1 And UBound(bodies) < 400 Then
                    For bi = 0 To UBound(bodies)
                        bb = bodies(bi).GetBodyBox
                        s = "  BODY;" & c.Name2 & ";" & bodies(bi).Name
                        For k = 0 To 5: s = s & ";" & MM(CDbl(bb(k))): Next k
                        LogLine s
                    Next bi
                End If
            End If
        Next i
    End If

    ' --- 2. harness part feature list
    Dim hp As SldWorks.ModelDoc2, f As SldWorks.Feature
    Set hp = swApp.OpenDoc6(WORKDIR & HARNESS_FILE, swDocPART, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_HARNESS errors=" & e & " warnings=" & w
    If Not hp Is Nothing Then
        Set f = hp.FirstFeature
        Do While Not f Is Nothing
            LogLine "F;" & f.Name & ";" & f.GetTypeName2
            Set f = f.GetNextFeature
        Loop
    End If

    ' --- 3. API self-test in a throw-away part (not saved)
    Dim tpl As String, tp As SldWorks.ModelDoc2, res As String
    tpl = swApp.GetUserPreferenceStringValue(swDefaultTemplatePart)
    Set tp = swApp.NewDocument(tpl, 0, 0, 0)
    If tp Is Nothing Then
        LogLine "TEST: cannot create part from template " & tpl
    Else
        Dim p(11) As Double
        p(0) = 0: p(1) = 0: p(2) = 0: p(3) = 0.05: p(4) = 0: p(5) = 0
        p(6) = 0.06: p(7) = 0.01: p(8) = 0: p(9) = 0.06: p(10) = 0.04: p(11) = 0.02
        res = MakeWire(tp, "TEST_WIRE", p, 0.002, 220, 38, 38, 0)
        LogLine "TEST_SWEEP=" & res & " bodybox=" & LastBodyBox(tp)
        Dim lo(2) As Double, hi(2) As Double
        lo(0) = 0.01: lo(1) = 0.02: lo(2) = 0.03: hi(0) = 0.04: hi(1) = 0.05: hi(2) = 0.07
        res = MakeBox(tp, "TEST_BOX", lo, hi, 250, 204, 21)
        LogLine "TEST_BOX=" & res & " allbodies=" & LastBodyBox(tp) & " (box body must be 10;20;30;40;50;70)"
        swApp.CloseDoc tp.GetTitle
    End If
    LogLine "CHECK_DONE"
    Close #fLog
End Sub

' ============================== BUILD ==============================
Sub BUILD_v8()
    Dim e As Long, w As Long, ln As String, a As Variant, i As Long, n As Long
    Dim nOK As Long, nFail As Long, res As String
    Set swApp = Application.SldWorks
    fLog = FreeFile
    Open WORKDIR & "BUILD_report_v8.txt" For Output As #fLog
    Dim doc As SldWorks.ModelDoc2
    Set doc = swApp.OpenDoc6(WORKDIR & HARNESS_FILE, swDocPART, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_HARNESS errors=" & e & " warnings=" & w
    If doc Is Nothing Then LogLine "FATAL": Close #fLog: Exit Sub
    swApp.ActivateDoc3 doc.GetTitle, False, swDontRebuildActiveDoc, e

    ' --- 1. suppress old harness geometry (reversible: Unsuppress to restore v7)
    Dim f As SldWorks.Feature, tn As String, nSup As Long
    doc.ClearSelection2 True
    Set f = doc.FirstFeature
    Do While Not f Is Nothing
        tn = f.GetTypeName2
        Select Case tn
            Case "3DProfileFeature", "ProfileFeature", "Sweep", "ICE", "Extrusion", "Boss", "BossThin", "Revolution", _
                 "Fillet", "Chamfer", "Cut", "LPattern", "CirPattern", "MirrorPattern", "Imported", "BaseBody", "Thicken", "Loft"
                If f.Select2(True, 0) Then nSup = nSup + 1
        End Select
        Set f = f.GetNextFeature
    Loop
    If nSup > 0 Then doc.EditSuppress2
    doc.ClearSelection2 True
    LogLine "SUPPRESSED_OLD_FEATURES=" & nSup

    ' --- 2. build
    Dim mv As SldWorks.ModelView
    Set mv = doc.ActiveView
    If Not mv Is Nothing Then mv.EnableGraphicsUpdate = False
    doc.FeatureManager.EnableFeatureTree = False
    doc.SketchManager.DisplayWhenAdded = False

    Dim fIn As Integer, pts() As Double, xyz As Variant, lo(2) As Double, hi(2) As Double
    Dim transp As Double
    ' read whole file, accept LF or CRLF line endings
    Dim allTxt As String, lines As Variant, li As Long
    fIn = FreeFile
    Open WORKDIR & PATHS_FILE For Binary Access Read As #fIn
    allTxt = Space$(LOF(fIn))
    Get #fIn, , allTxt
    Close #fIn
    lines = Split(Replace(allTxt, vbCr, ""), vbLf)
    LogLine "PATH_LINES=" & (UBound(lines) + 1)
    For li = 0 To UBound(lines)
        ln = lines(li)
        If Len(ln) > 2 And Left(ln, 1) <> "#" Then
            a = Split(ln, ";")
            If a(0) = "W" Then
                n = UBound(a) - 5
                ReDim pts(3 * n - 1)
                For i = 0 To n - 1
                    xyz = Split(a(6 + i), ",")
                    pts(3 * i) = Val(xyz(0)) / 1000#: pts(3 * i + 1) = Val(xyz(1)) / 1000#: pts(3 * i + 2) = Val(xyz(2)) / 1000#
                Next i
                transp = 0
                If Left(a(1), 2) = "T-" Then transp = 0.75
                res = MakeWire(doc, CStr(a(1)), pts, Val(a(5)) / 1000#, Val(a(2)), Val(a(3)), Val(a(4)), transp)
            ElseIf a(0) = "B" Then
                xyz = Split(a(5), ","): For i = 0 To 2: lo(i) = Val(xyz(i)) / 1000#: Next i
                xyz = Split(a(6), ","): For i = 0 To 2: hi(i) = Val(xyz(i)) / 1000#: Next i
                res = MakeBox(doc, CStr(a(1)), lo, hi, Val(a(2)), Val(a(3)), Val(a(4)))
            Else
                res = "SKIP"
            End If
            If Left(res, 2) = "OK" Then nOK = nOK + 1 Else nFail = nFail + 1
            LogLine a(1) & ";" & res
        End If
    Next li

    doc.FeatureManager.EnableFeatureTree = True
    doc.SketchManager.DisplayWhenAdded = True
    If Not mv Is Nothing Then mv.EnableGraphicsUpdate = True
    doc.ForceRebuild3 False
    doc.ShowNamedView2 "*Isometric", 7
    doc.ViewZoomtofit2
    Dim okSave As Boolean
    okSave = doc.Save3(swSaveAsOptions_Silent, e, w)
    LogLine "HARNESS_SAVE=" & okSave & " errors=" & e & " warnings=" & w
    LogLine "BUILT_OK=" & nOK & " FAILED=" & nFail

    ' --- 3. rebuild + save assembly
    Dim asmDoc As SldWorks.ModelDoc2
    Set asmDoc = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    If Not asmDoc Is Nothing Then
        swApp.ActivateDoc3 asmDoc.GetTitle, False, swDontRebuildActiveDoc, e
        asmDoc.ForceRebuild3 False
        okSave = asmDoc.Save3(swSaveAsOptions_Silent, e, w)
        LogLine "ASM_SAVE=" & okSave & " errors=" & e & " warnings=" & w
    End If
    LogLine "BUILD_DONE"
    Close #fLog
End Sub
