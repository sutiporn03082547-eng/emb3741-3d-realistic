Attribute VB_Name = "EMB3741_Drawers_v9"
Option Explicit
' =====================================================================
' EMB3741 v9 - SolidWorks 2025 VBA macro (ASCII only)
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

Dim swApp As SldWorks.SldWorks
Dim fLog As Integer

Private Sub LogLine(ByVal s As String)
    Print #fLog, s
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
    fLog = FreeFile
    Open WORKDIR & "CHECK_report_v9.txt" For Output As #fLog
    LogLine "SW_REVISION=" & swApp.RevisionNumber
    LogLine "WORKDIR=" & WORKDIR

    Dim asmDoc As SldWorks.ModelDoc2, asm As SldWorks.AssemblyDoc
    Set asmDoc = swApp.OpenDoc6(WORKDIR & ASM_FILE, swDocASSEMBLY, swOpenDocOptions_Silent, "", e, w)
    LogLine "OPEN_ASM errors=" & e & " warnings=" & w
    If asmDoc Is Nothing Then LogLine "FATAL: cannot open assembly": Close #fLog: Exit Sub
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
    Close #fLog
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
