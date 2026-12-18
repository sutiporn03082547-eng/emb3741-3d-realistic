Attribute VB_Name = "EMB3741_Drawers_v9"
Option Explicit
' =====================================================================
' EMB3741 v9 - SolidWorks 2025 VBA macro (ASCII only) - CHECK_v9 + BUILD_v9
'   Sub CHECK_v9 : READ-ONLY on the model. Writes CHECK_report_v9.txt:
'     1. top-level components: fixed/floating + transform
'     2. every assembly mate: type, entities, dimension value
'     3. screw holes (cylindrical faces r<=6.5mm) of every part
'     4. all faces of monitor arm / AIO / scanner (to place VESA + base bolts)
'     5. API self-test in a throw-away folder _apitest\ (new part, new
'        assembly, insert component, move, fix, coincident + limit mate)
'   Nothing in the real assembly or parts is changed or saved.
' =====================================================================
Const WORKDIR As String = "C:\Users\User\Desktop\WORK\12-69\12-17\02_SolidWorks_v9_Drawers\"
Const ASM_FILE As String = "BAILIDA_EMB3741_NewSystem_Assembly.SLDASM"
Const PARTS_FILE As String = "PARTS_v9.txt"
Const ARM_DY As Double = -0.0408
Const TRAVEL As Double = 0.28

Dim swApp As SldWorks.SldWorks
Dim logPath As String
Dim stage As String
Dim nErr As Long
Dim lastMate As Object

' log is reopened for every line, so nothing is lost if a run stops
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

Private Function F4(ByVal v As Double) As String
    F4 = Replace(Format(v, "0.0000"), ",", ".")
End Function

Private Function XfStr(c As SldWorks.Component2) As String
    Dim t As Variant, k As Integer, s As String
    If c.Transform2 Is Nothing Then XfStr = "noxf": Exit Function
    t = c.Transform2.ArrayData
    s = MM(t(9)) & ";" & MM(t(10)) & ";" & MM(t(11))
    For k = 0 To 8: s = s & ";" & F4(t(k)): Next k
    XfStr = s
End Function

Private Function BoxStr(bx As Variant) As String
    Dim k As Integer, s As String
    If Not IsArray(bx) Then BoxStr = "nobox": Exit Function
    For k = 0 To 5: s = s & MM(CDbl(bx(k))) & IIf(k < 5, ";", ""): Next k
    BoxStr = s
End Function

' faces of one component, PART frame (mm). allFaces=False -> only cylinders r<=rmax
Private Sub DumpFaces(c As SldWorks.Component2, ByVal allFaces As Boolean, ByVal rmax As Double, ByVal cap As Long)
    Dim bodies As Variant, info As Variant, bi As Long, fc As SldWorks.Face2, sf As SldWorks.Surface
    Dim p As Variant, n As Long, s As String
    bodies = c.GetBodies3(swSolidBody, info)
    If Not IsArray(bodies) Then Exit Sub
    For bi = 0 To UBound(bodies)
        Set fc = bodies(bi).GetFirstFace
        Do While Not fc Is Nothing
            Set sf = fc.GetSurface
            s = ""
            If sf.IsCylinder Then
                p = sf.CylinderParams
                If allFaces Or CDbl(p(6)) <= rmax Then
                    s = "H;" & c.Name2 & ";r=" & MM(CDbl(p(6))) & ";o=" & MM(CDbl(p(0))) & "," & MM(CDbl(p(1))) & "," & MM(CDbl(p(2))) & _
                        ";ax=" & F4(CDbl(p(3))) & "," & F4(CDbl(p(4))) & "," & F4(CDbl(p(5))) & ";box=" & BoxStr(fc.GetBox)
                End If
            ElseIf allFaces Then
                If sf.IsPlane Then
                    p = sf.PlaneParams
                    s = "P;" & c.Name2 & ";n=" & F4(CDbl(p(0))) & "," & F4(CDbl(p(1))) & "," & F4(CDbl(p(2))) & _
                        ";area=" & Format(fc.GetArea * 1000000#, "0") & ";box=" & BoxStr(fc.GetBox)
                Else
                    s = "O;" & c.Name2 & ";type=" & sf.Identity & ";box=" & BoxStr(fc.GetBox)
                End If
            End If
            If s <> "" Then
                LogLine "  " & s
                n = n + 1
                If n >= cap Then LogLine "  CAP_REACHED;" & c.Name2: Exit Sub
            End If
            Set fc = fc.GetNextFace
        Loop
    Next bi
End Sub

' ============================== CHECK ==============================
Sub CHECK_v9()
    Dim e As Long, w As Long, i As Long, k As Integer, s As String
    Set swApp = Application.SldWorks
    InitLog WORKDIR & "CHECK_report_v9.txt"
    LogLine "SW_REVISION=" & swApp.RevisionNumber
    LogLine "WORKDIR=" & WORKDIR

    Dim asmDoc As SldWorks.ModelDoc2, asm As SldWorks.AssemblyDoc
    Set asmDoc = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_ASM errors=" & e & " warnings=" & w
    If asmDoc Is Nothing Then LogLine "FATAL: cannot open assembly": Exit Sub
    Set asm = asmDoc
    asm.ResolveAllLightWeightComponents False
    LogLine "ASM_TITLE=" & asmDoc.GetTitle

    ' --- 1. top-level components
    Dim comps As Variant, c As SldWorks.Component2
    comps = asm.GetComponents(True)
    LogLine "#T;name;file;fixed;suppressed;TX;TY;TZ;R11..R33;box"
    For i = 0 To UBound(comps)
        Set c = comps(i)
        LogLine "T;" & c.Name2 & ";" & c.GetPathName & ";" & c.IsFixed & ";" & c.IsSuppressed & ";" & XfStr(c) & ";" & BoxStr(c.GetBox(False, False))
    Next i

    ' --- 2. mates
    Dim f As SldWorks.Feature, sf As SldWorks.Feature, mt As Object, me2 As Object, dd As Object
    Set f = asmDoc.FirstFeature
    Do While Not f Is Nothing
        If f.GetTypeName2 = "MateGroup" Then
            Set sf = f.GetFirstSubFeature
            Do While Not sf Is Nothing
                s = "M;" & sf.Name & ";" & sf.GetTypeName2 & ";sup=" & sf.IsSuppressed
                On Error Resume Next
                Set mt = Nothing
                Set mt = sf.GetSpecificFeature2
                If Not mt Is Nothing Then
                    s = s & ";type=" & mt.Type & ";align=" & mt.Alignment
                    For k = 0 To mt.GetMateEntityCount - 1
                        Set me2 = mt.MateEntity(k)
                        s = s & ";E" & k & "=" & me2.ReferenceComponent.Name2 & "/" & me2.ReferenceType2
                    Next k
                End If
                Set dd = sf.GetFirstDisplayDimension
                Do While Not dd Is Nothing
                    s = s & ";DIM=" & MM(dd.GetDimension.SystemValue)
                    Set dd = sf.GetNextDisplayDimension(dd)
                Loop
                On Error GoTo 0
                LogLine s
                Set sf = sf.GetNextSubFeature
            Loop
        End If
        Set f = f.GetNextFeature
    Loop

    ' --- 3/4. faces (all components incl. sub-assembly children)
    comps = asm.GetComponents(False)
    Dim nm As String
    For i = 0 To UBound(comps)
        Set c = comps(i)
        nm = c.Name2
        If InStr(nm, "19_Wire_Harness") = 0 And InStr(nm, "03_Lock_XG07C") = 0 And Not (InStr(nm, "SubAsm_Tray") > 0 And InStr(nm, "/") = 0) Then
            ' trays: only one instance is enough
            If InStr(nm, "02_Tray_Assembly") > 0 And InStr(nm, "SubAsm_Tray_With_5Locks-1/") = 0 Then GoTo nxt
            LogLine "FACES;" & nm & ";" & XfStr(c)
            If InStr(nm, "14_Monitor_Arm") > 0 Or InStr(nm, "15_AIO") > 0 Or InStr(nm, "18_Barcode") > 0 Then
                DumpFaces c, True, 0.0065, 1500
            Else
                DumpFaces c, False, 0.0065, 600
            End If
        End If
nxt:
    Next i
    ' one lock: all faces (mounting holes / latch)
    For i = 0 To UBound(comps)
        Set c = comps(i)
        If c.Name2 = "SubAsm_Tray_With_5Locks-1/03_Lock_XG07C-1" Then
            LogLine "FACES;" & c.Name2 & ";" & XfStr(c)
            DumpFaces c, True, 0.0065, 400
        End If
    Next i

    ' --- 5. API self-test (separate folder, real model untouched)
    ApiTest
    LogLine "CHECK_DONE"
End Sub

Private Function MakeBoxSimple(doc As SldWorks.ModelDoc2, ByVal x0 As Double, ByVal y0 As Double, ByVal x1 As Double, ByVal y1 As Double, ByVal depth As Double) As Boolean
    Dim f As SldWorks.Feature
    doc.ClearSelection2 True
    doc.Extension.SelectByID2 "Front Plane", "PLANE", 0, 0, 0, False, 0, Nothing, 0
    doc.SketchManager.InsertSketch True
    doc.SketchManager.CreateCornerRectangle x0, y0, 0, x1, y1, 0
    doc.SketchManager.InsertSketch True
    Set f = doc.FeatureManager.FeatureExtrusion3(True, False, False, swEndCondBlind, 0, depth, 0, False, False, False, False, _
                                 0, 0, False, False, False, False, False, True, True, swStartSketchPlane, 0, False)
    MakeBoxSimple = Not f Is Nothing
End Function

Private Sub ApiTest()
    Dim e As Long, w As Long, ok As Boolean, td As String, s As String
    td = WORKDIR & "_apitest\"
    On Error Resume Next
    MkDir td
    On Error GoTo 0
    Dim tplP As String, tplA As String
    tplP = swApp.GetUserPreferenceStringValue(swDefaultTemplatePart)
    tplA = swApp.GetUserPreferenceStringValue(swDefaultTemplateAssembly)
    LogLine "TPL_PART=" & tplP
    LogLine "TPL_ASM=" & tplA

    ' part A (fixed one) with an offset plane
    Dim pa As SldWorks.ModelDoc2, pf As SldWorks.Feature, rp As Object, t As Variant
    Set pa = swApp.NewDocument(tplP, 0, 0, 0)
    If pa Is Nothing Then LogLine "TEST: no part": Exit Sub
    LogLine "TEST_BOXA=" & MakeBoxSimple(pa, -0.05, 0, 0.05, 0.02, 0.1)
    pa.ClearSelection2 True
    pa.Extension.SelectByID2 "Front Plane", "PLANE", 0, 0, 0, False, 0, Nothing, 0
    Set pf = pa.FeatureManager.InsertRefPlane(swRefPlaneReferenceConstraint_Distance, 0.2, 0, 0, 0, 0)
    If pf Is Nothing Then
        LogLine "TEST_PLANE=FAIL"
    Else
        pf.Name = "STOP"
        Set rp = pf.GetSpecificFeature2
        t = rp.Transform.ArrayData
        LogLine "TEST_PLANE=OK origin=" & MM(t(9)) & ";" & MM(t(10)) & ";" & MM(t(11)) & " (offset 200 requested, sign shows direction)"
    End If
    pa.ClearSelection2 True
    pa.Extension.SelectByID2 "Front Plane", "PLANE", 0, 0, 0, False, 0, Nothing, 0
    Set pf = pa.FeatureManager.InsertRefPlane(swRefPlaneReferenceConstraint_Distance + swRefPlaneReferenceConstraint_OptionFlip, 0.2, 0, 0, 0, 0)
    If Not pf Is Nothing Then
        pf.Name = "STOP_FLIP"
        Set rp = pf.GetSpecificFeature2
        t = rp.Transform.ArrayData
        LogLine "TEST_PLANE_FLIP=OK origin=" & MM(t(9)) & ";" & MM(t(10)) & ";" & MM(t(11))
    Else
        LogLine "TEST_PLANE_FLIP=FAIL"
    End If
    ok = pa.Extension.SaveAs(td & "T_A.SLDPRT", swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, e, w)
    LogLine "TEST_SAVE_A=" & ok & " e=" & e
    swApp.CloseDoc pa.GetTitle

    ' part B (moving one)
    Dim pb As SldWorks.ModelDoc2
    Set pb = swApp.NewDocument(tplP, 0, 0, 0)
    LogLine "TEST_BOXB=" & MakeBoxSimple(pb, -0.03, 0.005, 0.03, 0.015, 0.05)
    ok = pb.Extension.SaveAs(td & "T_B.SLDPRT", swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, e, w)
    LogLine "TEST_SAVE_B=" & ok & " e=" & e
    swApp.CloseDoc pb.GetTitle

    ' assembly
    Dim ad As SldWorks.ModelDoc2, aa As SldWorks.AssemblyDoc, c1 As SldWorks.Component2, c2 As SldWorks.Component2
    Set ad = swApp.NewDocument(tplA, 0, 0, 0)
    If ad Is Nothing Then LogLine "TEST: no assembly": Exit Sub
    ok = ad.Extension.SaveAs(td & "T_ASM.SLDASM", swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, e, w)
    LogLine "TEST_SAVE_ASM=" & ok & " title=" & ad.GetTitle
    Set aa = ad
    swApp.OpenDoc6 td & "T_A.SLDPRT", swDocPART, swOpenDocOptions_Silent, "", e, w
    swApp.OpenDoc6 td & "T_B.SLDPRT", swDocPART, swOpenDocOptions_Silent, "", e, w
    swApp.ActivateDoc3 ad.GetTitle, False, swDontRebuildActiveDoc, e
    Set c1 = aa.AddComponent5(td & "T_A.SLDPRT", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", 0.1, 0.2, 0.3)
    Set c2 = aa.AddComponent5(td & "T_B.SLDPRT", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", 0.1, 0.2, 0.3)
    If c1 Is Nothing Or c2 Is Nothing Then LogLine "TEST_ADDCOMP=FAIL": Exit Sub
    LogLine "TEST_ADDCOMP=OK c1=" & c1.Name2 & " xf=" & XfStr(c1) & " box=" & BoxStr(c1.GetBox(False, False))
    LogLine "TEST_ADDCOMP c2=" & c2.Name2 & " xf=" & XfStr(c2) & " box=" & BoxStr(c2.GetBox(False, False))

    ' set exact transform
    Dim mu As SldWorks.MathUtility, d(15) As Double, xf As SldWorks.MathTransform
    Set mu = swApp.GetMathUtility
    d(0) = 1: d(4) = 1: d(8) = 1: d(9) = 0.5: d(10) = 0.6: d(11) = 0.7: d(12) = 1
    Set xf = mu.CreateTransform(d)
    c1.Transform2 = xf
    c2.Transform2 = xf
    ad.EditRebuild3
    LogLine "TEST_SETXF c1=" & XfStr(c1) & " c2=" & XfStr(c2) & " (want 500;600;700)"

    ' fix c1
    ad.ClearSelection2 True
    c1.Select4 False, Nothing, False
    aa.FixComponent
    LogLine "TEST_FIX c1 fixed=" & c1.IsFixed

    ' mates: by SelectByID2 name strings
    Dim at As String, er As Long, m As Object
    at = Replace(ad.GetTitle, ".SLDASM", "")
    at = Replace(at, ".sldasm", "")
    ad.ClearSelection2 True
    s = "Right Plane@" & c2.Name2 & "@" & at
    ok = ad.Extension.SelectByID2(s, "PLANE", 0, 0, 0, False, 1, Nothing, 0)
    ok = ok And ad.Extension.SelectByID2("Right Plane@" & c1.Name2 & "@" & at, "PLANE", 0, 0, 0, True, 1, Nothing, 0)
    LogLine "TEST_SEL_BYNAME=" & ok & " (" & s & ")"
    Set m = aa.AddMate5(swMateCOINCIDENT, swMateAlignALIGNED, False, 0, 0, 0, 0, 0, 0, 0, 0, False, False, 0, er)
    LogLine "TEST_MATE_COINC=" & (Not m Is Nothing) & " err=" & er

    ' mate via FeatureByName select (fallback method)
    Dim f1 As SldWorks.Feature, f2 As SldWorks.Feature
    ad.ClearSelection2 True
    Set f1 = c2.FeatureByName("Top Plane")
    Set f2 = c1.FeatureByName("Top Plane")
    ok = False
    If Not f1 Is Nothing And Not f2 Is Nothing Then
        ok = f1.Select2(False, 1) And f2.Select2(True, 1)
    End If
    LogLine "TEST_SEL_FEATBYNAME=" & ok
    Set m = aa.AddMate5(swMateCOINCIDENT, swMateAlignALIGNED, False, 0, 0, 0, 0, 0, 0, 0, 0, False, False, 0, er)
    LogLine "TEST_MATE_COINC2=" & (Not m Is Nothing) & " err=" & er

    ' limit distance: c2 Front Plane to c1 STOP plane, 200..500 mm
    ad.ClearSelection2 True
    ok = ad.Extension.SelectByID2("Front Plane@" & c2.Name2 & "@" & at, "PLANE", 0, 0, 0, False, 1, Nothing, 0)
    ok = ok And ad.Extension.SelectByID2("STOP@" & c1.Name2 & "@" & at, "PLANE", 0, 0, 0, True, 1, Nothing, 0)
    LogLine "TEST_SEL_STOP=" & ok
    Set m = aa.AddMate5(swMateDISTANCE, swMateAlignALIGNED, False, 0.2, 0.5, 0.2, 0, 0, 0, 0, 0, False, False, 0, er)
    If m Is Nothing Then
        LogLine "TEST_MATE_LIMIT=FAIL err=" & er
    Else
        LogLine "TEST_MATE_LIMIT=OK obj=" & TypeName(m) & " err=" & er
    End If
    ad.EditRebuild3
    LogLine "TEST_AFTER_MATES c2=" & XfStr(c2)
    ' move c2 forward 100 mm and backward 100 mm and see what the solver keeps
    d(11) = 0.8: Set xf = mu.CreateTransform(d): c2.Transform2 = xf: ad.EditRebuild3
    LogLine "TEST_MOVE_FWD100 c2=" & XfStr(c2)
    d(11) = 0.6: Set xf = mu.CreateTransform(d): c2.Transform2 = xf: ad.EditRebuild3
    LogLine "TEST_MOVE_BACK100 c2=" & XfStr(c2)
    ok = ad.Save3(swSaveAsOptions_Silent, e, w)
    LogLine "TEST_SAVE_ASM2=" & ok & " e=" & e
    swApp.CloseDoc ad.GetTitle
End Sub

' =====================================================================
' Sub BUILD_v9 : works in WORKDIR (copy of 01 folder) and SAVES there.
'   1. builds 3 new parts from PARTS_v9.txt:
'        26_Shelf_Slides_5Bins (outer slide members + slide/lock/shelf screws
'                               + planes P_COL1..5, STOP)  -> 7x, fixed
'        24_Bin_Drawer         (bin + front panel + handle + inner slides)
'                                                          -> 35x, slide 0..280 mm
'        27_Fasteners_Fixed    (all bolts of fixed parts, assembly frame) -> 1x
'   2. trays (shelves): old LimitDistance mates SUPPRESSED (not deleted) and
'      replaced by Distance 25 mm (tray at Y605 closes 195.96 -> 25)
'   3. monitor arm moved down ARM_DY (VESA plate centre = AIO VESA centre)
'   4. each bin: Right Plane = shelf P_COLn, Top Plane = shelf Top Plane,
'      Front Plane to shelf STOP = limit distance 1000..1280 mm
' =====================================================================

Private Sub Colorize(f As SldWorks.Feature, ByVal r As Double, ByVal g As Double, ByVal b As Double)
    Dim mp(8) As Double
    mp(0) = r / 255#: mp(1) = g / 255#: mp(2) = b / 255#
    mp(3) = 1: mp(4) = 1: mp(5) = 0.5: mp(6) = 0.4: mp(7) = 0: mp(8) = 0
    On Error Resume Next
    f.SetMaterialPropertyValues2 mp, swThisConfiguration, Empty
    On Error GoTo 0
End Sub

Private Function P3(ByVal s As String, pts() As Double, ByVal k As Integer) As Boolean
    Dim a As Variant
    a = Split(s, ",")
    pts(3 * k) = Val(a(0)) / 1000#: pts(3 * k + 1) = Val(a(1)) / 1000#: pts(3 * k + 2) = Val(a(2)) / 1000#
    P3 = True
End Function

Private Function MakeCyl(doc As SldWorks.ModelDoc2, ByVal id As String, pts() As Double, ByVal dia As Double, _
                         ByVal r As Double, ByVal g As Double, ByVal b As Double) As String
    Dim sm As SldWorks.SketchManager: Set sm = doc.SketchManager
    Dim fm As SldWorks.FeatureManager: Set fm = doc.FeatureManager
    Dim seg As Object, skF As SldWorks.Feature, f As SldWorks.Feature, sd As Object
    doc.ClearSelection2 True
    sm.Insert3DSketch True
    sm.AddToDB = True
    Set seg = sm.CreateLine(pts(0), pts(1), pts(2), pts(3), pts(4), pts(5))
    sm.AddToDB = False
    sm.Insert3DSketch True
    If seg Is Nothing Then MakeCyl = "FAIL_SKETCH": Exit Function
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
    If f Is Nothing Then MakeCyl = "FAIL_SWEEP": Exit Function
    On Error Resume Next
    f.Name = id
    On Error GoTo 0
    Colorize f, r, g, b
    MakeCyl = "OK"
End Function

Private Function MakeBox9(doc As SldWorks.ModelDoc2, ByVal id As String, lo() As Double, hi() As Double, _
                          ByVal r As Double, ByVal g As Double, ByVal b As Double) As String
    Dim sm As SldWorks.SketchManager: Set sm = doc.SketchManager
    Dim skF As SldWorks.Feature, f As SldWorks.Feature
    Dim t0 As Long, off As Double, flipOff As Boolean
    doc.ClearSelection2 True
    doc.Extension.SelectByID2 "Front Plane", "PLANE", 0, 0, 0, False, 0, Nothing, 0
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
    Set f = doc.FeatureManager.FeatureExtrusion3(True, False, False, swEndCondBlind, 0, hi(2) - lo(2), 0, False, False, False, False, _
                                 0, 0, False, False, False, False, False, True, True, t0, off, flipOff)
    If f Is Nothing Then MakeBox9 = "FAIL_EXTRUDE": Exit Function
    On Error Resume Next
    f.Name = id
    On Error GoTo 0
    Colorize f, r, g, b
    MakeBox9 = "OK"
End Function

' offset plane with checked direction. idx = 9 (X, from Right Plane) or 11 (Z, from Front Plane)
Private Function MakePlane(doc As SldWorks.ModelDoc2, ByVal baseName As String, ByVal dist As Double, ByVal nm As String, ByVal idx As Integer) As String
    Dim pf As SldWorks.Feature, t As Variant, opt As Long, attempt As Integer
    For attempt = 0 To 1
        opt = swRefPlaneReferenceConstraint_Distance
        If (dist < 0) Xor (attempt = 1) Then opt = opt + swRefPlaneReferenceConstraint_OptionFlip
        doc.ClearSelection2 True
        doc.Extension.SelectByID2 baseName, "PLANE", 0, 0, 0, False, 0, Nothing, 0
        Set pf = doc.FeatureManager.InsertRefPlane(opt, Abs(dist), 0, 0, 0, 0)
        If pf Is Nothing Then MakePlane = "FAIL": Exit Function
        t = pf.GetSpecificFeature2.Transform.ArrayData
        If Abs(t(idx) - dist) < 0.0001 Then
            pf.Name = nm
            MakePlane = "OK at " & MM(t(idx))
            Exit Function
        End If
        doc.ClearSelection2 True
        pf.Select2 False, 0
        doc.EditDelete
    Next attempt
    MakePlane = "FAIL_DIRECTION"
End Function

Private Function BuildPart(lines As Variant, ByVal startLi As Long, ByVal pname As String, ByRef nOK As Long, ByRef nFail As Long) As Long
    ' builds lines after PART until END, returns index of END line
    Dim doc As SldWorks.ModelDoc2, li As Long, a As Variant, res As String, e As Long, w As Long
    Dim pts(5) As Double, lo(2) As Double, hi(2) As Double, xyz As Variant, i As Integer
    Set doc = swApp.NewDocument(swApp.GetUserPreferenceStringValue(swDefaultTemplatePart), 0, 0, 0)
    If doc Is Nothing Then LogLine "FATAL_NEWPART " & pname: BuildPart = UBound(lines): Exit Function
    Dim mv As SldWorks.ModelView: Set mv = doc.ActiveView
    If Not mv Is Nothing Then mv.EnableGraphicsUpdate = False
    doc.FeatureManager.EnableFeatureTree = False
    doc.SketchManager.DisplayWhenAdded = False
    li = startLi + 1
    Do While li <= UBound(lines)
        If Left(lines(li), 3) = "END" Then Exit Do
        If Len(lines(li)) > 2 And Left(lines(li), 1) <> "#" Then
            a = Split(lines(li), ";")
            If a(0) = "B" Then
                xyz = Split(a(5), ","): For i = 0 To 2: lo(i) = Val(xyz(i)) / 1000#: Next i
                xyz = Split(a(6), ","): For i = 0 To 2: hi(i) = Val(xyz(i)) / 1000#: Next i
                res = MakeBox9(doc, CStr(a(1)), lo, hi, Val(a(2)), Val(a(3)), Val(a(4)))
            ElseIf a(0) = "S" Then
                P3 CStr(a(6)), pts, 0: P3 CStr(a(7)), pts, 1
                res = MakeCyl(doc, CStr(a(1)), pts, Val(a(5)) / 1000#, Val(a(2)), Val(a(3)), Val(a(4)))
            Else
                res = "SKIP"
            End If
            If Left(res, 2) = "OK" Then nOK = nOK + 1 Else nFail = nFail + 1: LogLine "FAIL;" & pname & ";" & a(1) & ";" & res
        End If
        li = li + 1
    Loop
    If pname = "26_Shelf_Slides_5Bins" Then
        LogLine "PLANE P_COL1 " & MakePlane(doc, "Right Plane", -0.232, "P_COL1", 9)
        LogLine "PLANE P_COL2 " & MakePlane(doc, "Right Plane", -0.116, "P_COL2", 9)
        LogLine "PLANE P_COL4 " & MakePlane(doc, "Right Plane", 0.116, "P_COL4", 9)
        LogLine "PLANE P_COL5 " & MakePlane(doc, "Right Plane", 0.232, "P_COL5", 9)
        LogLine "PLANE STOP " & MakePlane(doc, "Front Plane", -1#, "STOP", 11)
    End If
    doc.FeatureManager.EnableFeatureTree = True
    doc.SketchManager.DisplayWhenAdded = True
    If Not mv Is Nothing Then mv.EnableGraphicsUpdate = True
    doc.ForceRebuild3 False
    Dim ok As Boolean
    ok = doc.Extension.SaveAs(WORKDIR & pname & ".SLDPRT", swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, e, w)
    LogLine "PART_SAVED;" & pname & ";" & ok & ";e=" & e & ";bodies=" & BodyCount(doc)
    BuildPart = li
End Function

Private Function BodyCount(doc As SldWorks.ModelDoc2) As Long
    Dim pd As SldWorks.PartDoc, v As Variant
    Set pd = doc
    v = pd.GetBodies2(swSolidBody, False)
    If IsArray(v) Then BodyCount = UBound(v) + 1
End Function

Private Function MakeXf(ByVal x As Double, ByVal y As Double, ByVal z As Double) As SldWorks.MathTransform
    Dim d(15) As Double
    d(0) = 1: d(4) = 1: d(8) = 1: d(9) = x: d(10) = y: d(11) = z: d(12) = 1
    Dim mu As SldWorks.MathUtility
    Set mu = swApp.GetMathUtility
    Set MakeXf = mu.CreateTransform(d)
End Function

Private Function AddFixed(aa As SldWorks.AssemblyDoc, ad As SldWorks.ModelDoc2, ByVal path As String, _
                          ByVal x As Double, ByVal y As Double, ByVal z As Double, ByVal fixIt As Boolean) As SldWorks.Component2
    Dim c As SldWorks.Component2
    Set c = aa.AddComponent5(path, swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", x, y, z)
    If c Is Nothing Then Set AddFixed = Nothing: Exit Function
    LogLine "STEP;added;" & c.Name2
    Dim xfA As SldWorks.MathTransform
    Set xfA = MakeXf(x, y, z)
    c.Transform2 = xfA
    If fixIt Then
        ad.ClearSelection2 True
        c.Select4 False, Nothing, False
        aa.FixComponent
    End If
    Set AddFixed = c
End Function

' plane of a component by name; standard planes also by order (Front, Top, Right = RefPlane 1,2,3)
Private Function GetPlane(aa As SldWorks.AssemblyDoc, ByVal compName As String, ByVal pname As String) As SldWorks.Feature
    Dim c As SldWorks.Component2, f As SldWorks.Feature, n As Integer, want As Integer
    Set GetPlane = Nothing
    Set c = aa.GetComponentByName(compName)
    If c Is Nothing Then Exit Function
    Set f = c.FeatureByName(pname)
    If Not f Is Nothing Then Set GetPlane = f: Exit Function
    If pname = "Front Plane" Then want = 1
    If pname = "Top Plane" Then want = 2
    If pname = "Right Plane" Then want = 3
    If want = 0 Then Exit Function
    Set f = c.FirstFeature
    Do While Not f Is Nothing
        If f.GetTypeName2 = "RefPlane" Then
            n = n + 1
            If n = want Then Set GetPlane = f: Exit Function
        End If
        Set f = f.GetNextFeature
    Loop
End Function

' s1/s2 = "Plane@Component@Assembly"
Private Function Mate2Planes(ad As SldWorks.ModelDoc2, aa As SldWorks.AssemblyDoc, ByVal s1 As String, ByVal s2 As String, _
                             ByVal mtype As Long, ByVal d As Double, ByVal dmax As Double, ByVal dmin As Double, _
                             Optional ByVal flipIt As Boolean = False) As String
    Dim ok As Boolean, ok1 As Boolean, ok2 As Boolean, er As Long, m As Object, how As String
    Dim p1 As Variant, p2 As Variant, f1 As SldWorks.Feature, f2 As SldWorks.Feature
    ad.ClearSelection2 True
    ' COM may return True as 1: never use Not/And on these results, compare with False
    ok1 = ad.Extension.SelectByID2(s1, "PLANE", 0, 0, 0, False, 1, Nothing, 0)
    ok2 = False
    If ok1 <> False Then ok2 = ad.Extension.SelectByID2(s2, "PLANE", 0, 0, 0, True, 1, Nothing, 0)
    how = "BYNAME"
    If ok1 = False Or ok2 = False Then
        how = "BYFEATURE"
        ad.ClearSelection2 True
        p1 = Split(s1, "@"): p2 = Split(s2, "@")
        Set f1 = GetPlane(aa, CStr(p1(1)), CStr(p1(0)))
        Set f2 = GetPlane(aa, CStr(p2(1)), CStr(p2(0)))
        If f1 Is Nothing Or f2 Is Nothing Then
            Mate2Planes = "FAIL_NOPLANE(" & (Not f1 Is Nothing) & "," & (Not f2 Is Nothing) & ")": Exit Function
        End If
        ok1 = f1.Select2(False, 1)
        ok2 = f2.Select2(True, 1)
        If ok1 = False Or ok2 = False Then Mate2Planes = "FAIL_SELECT(" & ok1 & "," & ok2 & ")": Exit Function
    End If
    Set m = aa.AddMate5(mtype, swMateAlignALIGNED, flipIt, d, dmax, dmin, 0, 0, 0, 0, 0, False, False, 0, er)
    Set lastMate = m
    If m Is Nothing Or er <> 1 Then Mate2Planes = "FAIL_MATE_" & how & " err=" & er Else Mate2Planes = "OK"
End Function

' distance mate, then rebuild and check the component Z; if the solver put it on the
' wrong side, delete that mate and add it again with the other flip
Private Function MateDistZ(ad As SldWorks.ModelDoc2, aa As SldWorks.AssemblyDoc, ByVal s1 As String, ByVal s2 As String, _
                           ByVal d As Double, ByVal dmax As Double, ByVal dmin As Double, ByVal compName As String, ByVal wantZ As Double) As String
    Dim r As String, attempt As Integer, fl As Boolean, c As SldWorks.Component2, t As Variant, mf As SldWorks.Feature
    fl = True
    For attempt = 1 To 2
        r = Mate2Planes(ad, aa, s1, s2, swMateDISTANCE, d, dmax, dmin, fl)
        If r <> "OK" Then MateDistZ = r & "_flip" & fl: Exit Function
        ad.EditRebuild3
        Set c = aa.GetComponentByName(compName)
        t = c.Transform2.ArrayData
        If Abs(t(11) - wantZ) < 0.0001 Then MateDistZ = "OK_flip" & fl: Exit Function
        LogLine "STEP;wrong_side;" & compName & ";z=" & MM(t(11)) & ";flip=" & fl
        Set mf = lastMate
        ad.ClearSelection2 True
        mf.Select2 False, 0
        ad.EditDelete
        ad.EditRebuild3
        fl = Not fl
    Next attempt
    MateDistZ = "FAIL_SIDE"
End Function

Sub BUILD_v9()
    Dim e As Long, w As Long, li As Long, nOK As Long, nFail As Long, i As Long, k As Integer, s As String
    Set swApp = Application.SldWorks
    InitLog WORKDIR & "BUILD_report_v9.txt"
    nErr = 0
    LogLine "SW_REVISION=" & swApp.RevisionNumber
    LogLine "WORKDIR=" & WORKDIR
    On Error GoTo EH

    ' --- 1. new parts
    stage = "parts": LogLine "STAGE;parts"

    Dim allTxt As String, lines As Variant, fIn As Integer, a As Variant
    fIn = FreeFile
    Open WORKDIR & PARTS_FILE For Binary Access Read As #fIn
    allTxt = Space$(LOF(fIn))
    Get #fIn, , allTxt
    Close #fIn
    lines = Split(Replace(allTxt, vbCr, ""), vbLf)
    LogLine "PARTS_LINES=" & (UBound(lines) + 1)
    li = 0
    Do While li <= UBound(lines)
        If Left(lines(li), 5) = "PART;" Then
            a = Split(lines(li), ";")
            li = BuildPart(lines, li, CStr(a(1)), nOK, nFail)
        End If
        li = li + 1
    Loop
    LogLine "PART_FEATURES_OK=" & nOK & " FAILED=" & nFail

    ' --- 2. assembly
    stage = "open_asm": LogLine "STAGE;open_asm"

    Dim ad As SldWorks.ModelDoc2, aa As SldWorks.AssemblyDoc
    Set ad = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_ASM errors=" & e & " warnings=" & w
    If ad Is Nothing Then LogLine "FATAL": Exit Sub
    LogLine "ASM_TITLE=" & ad.GetTitle & ";READONLY=" & ad.IsOpenedReadOnly & ";VIEWONLY=" & ad.IsOpenedViewOnly
    swApp.ActivateDoc3 ad.GetTitle, False, swDontRebuildActiveDoc, e
    Set aa = ad
    aa.ResolveAllLightWeightComponents False
    Dim at As String
    at = ad.GetTitle
    If UCase(Right(at, 7)) = ".SLDASM" Then at = Left(at, Len(at) - 7)

    ' --- 2a. trays: suppress their mates, close, fix
    stage = "tray_mates": LogLine "STAGE;tray_mates"
    Dim comps As Variant, c As SldWorks.Component2, f As SldWorks.Feature, sf As SldWorks.Feature, mt As Object
    Dim trayName(7) As String, trayY(7) As Double, t As Variant, nT As Integer, tn As Integer, nSup As Long, hit As Boolean
    comps = aa.GetComponents(True)
    ad.ClearSelection2 True
    Set f = ad.FirstFeature
    Do While Not f Is Nothing
        If f.GetTypeName2 = "MateGroup" Then
            Set sf = f.GetFirstSubFeature
            Do While Not sf Is Nothing
                hit = False
                On Error Resume Next
                Set mt = Nothing
                Set mt = sf.GetSpecificFeature2
                If Not mt Is Nothing Then
                    For k = 0 To mt.GetMateEntityCount - 1
                        If InStr(mt.MateEntity(k).ReferenceComponent.Name2, "SubAsm_Tray_With_5Locks-") = 1 Then hit = True
                    Next k
                End If
                On Error GoTo EH
                If hit And sf.GetTypeName2 = "MateLimitDistanceDim" Then
                    If sf.Select2(True, 0) Then nSup = nSup + 1: LogLine "SUPPRESS_MATE;" & sf.Name
                End If
                Set sf = sf.GetNextSubFeature
            Loop
        End If
        Set f = f.GetNextFeature
    Loop
    If nSup > 0 Then ad.EditSuppress2
    ad.ClearSelection2 True
    LogLine "TRAY_MATES_SUPPRESSED=" & nSup
    stage = "tray_fix": LogLine "STAGE;tray_fix"
    swApp.ActivateDoc3 ad.GetTitle, False, swDontRebuildActiveDoc, e
    LogLine "ACTIVE_DOC=" & swApp.ActiveDoc.GetTitle
    ad.EditRebuild3
    LogLine "REBUILT_AFTER_SUPPRESS"
    Dim xfT As SldWorks.MathTransform, tnm As String, ti As Integer, r1 As String
    For ti = 1 To 7
        tnm = "SubAsm_Tray_With_5Locks-" & ti
        stage = "tray_get " & tnm: LogLine "STEP;get;" & tnm
        Set c = Nothing
        Set c = aa.GetComponentByName(tnm)
        If c Is Nothing Then
            LogLine "TRAY_NOT_FOUND;" & tnm
        Else
            stage = "tray_xf " & tnm: LogLine "STEP;read_xf;" & tnm
            t = c.Transform2.ArrayData
            tn = CInt((0.921 - t(10)) / 0.079) + 1
            LogLine "STEP;tn=" & tn & ";y=" & MM(t(10)) & ";z=" & MM(t(11))
            If tn >= 1 And tn <= 7 Then
                stage = "tray_mate " & tnm: LogLine "STEP;mate25;" & tnm
                r1 = MateDistZ(ad, aa, "Front Plane@" & tnm & "@" & at, "Front Plane@01_Cart_Body_BAILIDA-1@" & at, 0.025, 0, 0, tnm, 0.025)
                trayName(tn) = tnm: trayY(tn) = t(10): nT = nT + 1
                LogLine "TRAY;T" & tn & ";" & tnm & ";mate=" & r1 & ";xf=" & XfStr(c)
            End If
        End If
    Next ti
    LogLine "TRAYS_FOUND=" & nT

    ' --- 2b. monitor arm down
    stage = "arm": LogLine "STAGE;arm"
    comps = aa.GetComponents(True)

    For i = 0 To UBound(comps)
        Set c = comps(i)
        If InStr(c.Name2, "14_Monitor_Arm") = 1 Then
            LogLine "ARM_BEFORE;" & XfStr(c)
            t = c.Transform2.ArrayData
            ad.ClearSelection2 True
            c.Select4 False, Nothing, False
            aa.UnfixComponent
            LogLine "STEP;arm_unfixed"
            Set xfT = MakeXf(t(9), t(10) + ARM_DY, t(11))
            c.Transform2 = xfT
            LogLine "STEP;arm_moved"
            ad.ClearSelection2 True
            c.Select4 False, Nothing, False
            aa.FixComponent
            LogLine "ARM_AFTER;" & XfStr(c) & ";fixed=" & c.IsFixed
        End If
    Next i

    ' --- 2c. fixed fasteners
    stage = "fasteners": LogLine "STAGE;fasteners"
    Set c = AddFixed(aa, ad, WORKDIR & "27_Fasteners_Fixed.SLDPRT", 0, 0, 0, True)
    If c Is Nothing Then LogLine "ADD_FASTENERS=FAIL" Else LogLine "ADD_FASTENERS=OK;" & c.Name2 & ";" & XfStr(c)

    ' --- 2d. shelves
    stage = "shelves_bins": LogLine "STAGE;shelves_bins"
    swApp.ActivateDoc3 ad.GetTitle, False, swDontRebuildActiveDoc, e
    LogLine "ACTIVE_DOC=" & swApp.ActiveDoc.GetTitle
    Dim colX(5) As Double, sh As SldWorks.Component2, bn As SldWorks.Component2, ci As Integer
    Dim r2 As String, r3 As String, pcol As String, nBin As Long, nMateOK As Long
    colX(1) = -0.232: colX(2) = -0.116: colX(3) = 0: colX(4) = 0.116: colX(5) = 0.232
    For tn = 1 To 7
        If trayName(tn) <> "" Then
            Set sh = AddFixed(aa, ad, WORKDIR & "26_Shelf_Slides_5Bins.SLDPRT", 0, trayY(tn), 0.025, True)
            If sh Is Nothing Then
                LogLine "ADD_SHELF;T" & tn & ";FAIL"
            Else
                LogLine "ADD_SHELF;T" & tn & ";" & sh.Name2 & ";" & XfStr(sh)
                For ci = 1 To 5
                    stage = "bin T" & tn & " ID" & ci
                    Set bn = AddFixed(aa, ad, WORKDIR & "24_Bin_Drawer.SLDPRT", colX(ci), trayY(tn), 0.025, False)
                    If bn Is Nothing Then
                        LogLine "ADD_BIN;T" & tn & ";ID" & ci & ";FAIL"
                    Else
                        nBin = nBin + 1
                        If ci = 3 Then pcol = "Right Plane" Else pcol = "P_COL" & ci
                        r1 = Mate2Planes(ad, aa, "Right Plane@" & bn.Name2 & "@" & at, pcol & "@" & sh.Name2 & "@" & at, swMateCOINCIDENT, 0, 0, 0)
                        r2 = Mate2Planes(ad, aa, "Top Plane@" & bn.Name2 & "@" & at, "Top Plane@" & sh.Name2 & "@" & at, swMateCOINCIDENT, 0, 0, 0)
                        r3 = MateDistZ(ad, aa, "Front Plane@" & bn.Name2 & "@" & at, "STOP@" & sh.Name2 & "@" & at, 1#, 1# + TRAVEL, 1#, bn.Name2, 0.025)
                        If r1 = "OK" Then nMateOK = nMateOK + 1
                        If r2 = "OK" Then nMateOK = nMateOK + 1
                        If Left(r3, 2) = "OK" Then nMateOK = nMateOK + 1
                        LogLine "BIN;T" & tn & ";ID" & ci & ";" & bn.Name2 & ";mates=" & r1 & "," & r2 & "," & r3 & ";xf=" & XfStr(bn)
                    End If
                Next ci
            End If
        End If
    Next tn
    LogLine "BINS_ADDED=" & nBin & " MATES_OK=" & nMateOK & " (want 35 / 105)"

    ' --- 3. rebuild, verify bin positions, save
    stage = "rebuild_save": LogLine "STAGE;rebuild_save"
    ad.ForceRebuild3 False
    comps = aa.GetComponents(True)
    Dim nBad As Long
    For i = 0 To UBound(comps)
        Set c = comps(i)
        If InStr(c.Name2, "24_Bin_Drawer") = 1 Or InStr(c.Name2, "SubAsm_Tray") = 1 Or InStr(c.Name2, "26_Shelf") = 1 Or InStr(c.Name2, "14_Monitor_Arm") = 1 Then
            t = c.Transform2.ArrayData
            If InStr(c.Name2, "14_Monitor_Arm") = 0 And Abs(t(11) - 0.025) > 0.0001 Then nBad = nBad + 1: LogLine "BAD_POS;" & c.Name2 & ";" & XfStr(c)
            LogLine "FINAL;" & c.Name2 & ";" & XfStr(c)
        End If
    Next i
    LogLine "BAD_POSITIONS=" & nBad
    ad.ShowNamedView2 "*Isometric", 7
    ad.ViewZoomtofit2
    Dim okSave As Boolean
    If nErr = 0 Then
        okSave = ad.Save3(swSaveAsOptions_Silent, e, w)
        LogLine "ASM_SAVE=" & okSave & " errors=" & e & " warnings=" & w
        If okSave = False Then
            LogLine "ASM_READONLY_NOW=" & ad.IsOpenedReadOnly
            ' list referenced documents that are open read-only (they block Save3)
            Dim vd As Variant, md As SldWorks.ModelDoc2, seen As String
            vd = aa.GetComponents(False)
            For i = 0 To UBound(vd)
                Set md = vd(i).GetModelDoc2
                If Not md Is Nothing Then
                    If InStr(seen, "|" & md.GetPathName & "|") = 0 Then
                        seen = seen & "|" & md.GetPathName & "|"
                        If md.IsOpenedReadOnly Or md.GetSaveFlag Then LogLine "DOC;" & md.GetPathName & ";readonly=" & md.IsOpenedReadOnly & ";dirty=" & md.GetSaveFlag
                    End If
                End If
            Next i
            okSave = ad.Extension.SaveAs(WORKDIR & ASM_FILE, swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, e, w)
            LogLine "ASM_SAVEAS_SAMEPATH=" & okSave & " errors=" & e & " warnings=" & w
        End If
    Else
        LogLine "ASM_NOT_SAVED because ERR_COUNT=" & nErr & " (assembly left open for inspection)"
    End If
    LogLine "ERR_COUNT=" & nErr
    LogLine "BUILD_DONE"
    Exit Sub
EH:
    nErr = nErr + 1
    LogLine "ERR;" & stage & ";" & Err.Number & ";" & Err.Description
    Resume Next
End Sub
