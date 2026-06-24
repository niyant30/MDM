Dim dd, mm, yyyy, hh, mn, ss, yyyymmddhhmnss
Dim dt 
dt = Now()
dd = Right("00" & Day(dt), 2)
mm = Right("00" & Month(dt), 2)
yyyy = Right("0000" & Year(dt), 4)
hh = Right("00" & Hour(dt), 2)
mn = Right("00" & Minute(dt), 2)
ss = Right("00" & Second(dt), 2)
' 🟢 FIX: Generate timestamp with milliseconds in VBScript
Dim wmi, os, localTime
Set wmi = GetObject("winmgmts:\\.\root\cimv2")
Set os = wmi.ExecQuery("Select LocalDateTime from Win32_OperatingSystem")
For Each prop In os
    localTime = prop.LocalDateTime ' Format: 20260416170734.123000+330
Next

' Extract parts: YYYY-MM-DD HH:MM:SS.mmm
yyyymmddhhmnss = Mid(localTime, 1, 4) & "-" & Mid(localTime, 5, 2) & "-" & Mid(localTime, 7, 2) & " " & _
                 Mid(localTime, 9, 2) & ":" & Mid(localTime, 11, 2) & ":" & Mid(localTime, 13, 2) & "." & Mid(localTime, 16, 3)
WScript.Echo "Process started."
 
Set wshell = CreateObject("WScript.Shell")
Dim isSelectedTables
Dim dbname
Dim schema
Dim servername
 
Set fs = CreateObject("Scripting.FileSystemObject")
'Dim tstr As TextStream
Dim basePath
Dim delflg
delflg = 1
basePath = "./Sync"   
 
Set con = CreateObject("ADODB.Connection")
Set rs  = CreateObject("ADODB.Recordset")
 
 
con.ConnectionString = "Provider=SQLNCLI11;Data Source=VHZDLQA\DWHDBQA2K22;Initial Catalog=MDM;User ID=VMJ_SETUP;Password=VMJ_SETUP@1234"
con.CommandTimeout = 0
con.Open
 
 
rs.Open "SET NOCOUNT ON; SELECT ServerName, DBName, SchemaName, TableName FROM MDM.dbo.tblTablesDetailsMDM WHERE TargetDBName='[MDM_Data]'", con
 
Set wshell = CreateObject("WScript.Shell")
wshell.CurrentDirectory = basePath
 
strtext = ""
Dim cntr
cntr = 1
 
While Not rs.EOF ' and cntr <= 5
    ' Keeping same style (no quotes on args)
    WScript.Echo "CMD /C .\SyncProcessonly.bat " & rs("ServerName") & " " & rs("DBName") & " " & rs("SchemaName") & " " & rs("TableName") & " " & yyyymmddhhmnss
 
    ' Fire-and-forget: 0 = hidden, False = do NOT wait
    wshell.Run "CMD /C .\SyncProcessonly.bat " & rs("ServerName") & " " & rs("DBName") & " " & rs("SchemaName") & " " & rs("TableName") & " " & yyyymmddhhmnss, 0, False
 
    cntr = cntr + 1
    rs.MoveNext
Wend
 
WScript.Echo "Process over. Total processed : " & CStr(cntr)
 
' Cleanup
On Error Resume Next
rs.Close
con.Close
Set rs = Nothing
Set con = Nothing
Set wshell = Nothing
On Error GoTo 0