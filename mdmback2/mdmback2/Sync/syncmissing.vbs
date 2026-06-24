' =========================================================
' SUB-SERVER DIRECT FIRE-AND-FORGET LAUNCHER (WITH TIMING)
' =========================================================
Option Explicit

Dim dd, mm, yyyy, hh, mn, ss, yyyymmddhhmnss, dt, startTime, endTime
dt = now()
dd = right("00" & day(dt),2)
mm = right("00" & month(dt),2)
yyyy = right("0000" & year(dt),4)
hh = right("00" & hour(dt),2)
mn = right("00" & minute(dt),2)
ss = right("00" & second(dt),2)
Dim wmi, os, localTime, prop
Set wmi = GetObject("winmgmts:\\.\root\cimv2")
Set os = wmi.ExecQuery("Select LocalDateTime from Win32_OperatingSystem")
For Each prop In os
    localTime = prop.LocalDateTime ' Format: 20260416170734.123000+330
Next

' Extract parts: YYYY-MM-DD HH:MM:SS.mmm
yyyymmddhhmnss = Mid(localTime, 1, 4) & "-" & Mid(localTime, 5, 2) & "-" & Mid(localTime, 7, 2) & " " & _
                 Mid(localTime, 9, 2) & ":" & Mid(localTime, 11, 2) & ":" & Mid(localTime, 13, 2) & "." & Mid(localTime, 16, 3)

WScript.Echo "================================================="
WScript.Echo "   REPLICATION PROCESS STARTED"
WScript.Echo "   Start Time: " & yyyymmddhhmnss
WScript.Echo "================================================="

startTime = Timer ' Start the clock

Dim HubServer, HubDB, LocalDB, conStr, basePath, wshell, con, rs, sqlList, cntr, args
HubServer = "VHZPDDWH\LNDBWH"
HubDB     = "MDM_DATA"
LocalDB   = "MDM_DATA"
basePath  = "./Sync"

Set wshell = CreateObject("WScript.Shell")
wshell.CurrentDirectory = basePath

Set con = CreateObject("ADODB.Connection")
conStr = "Provider=SQLNCLI11;Data Source=LNSQLAGL;Initial Catalog=MDM;User ID=VMJ_SETUP;Password=VMJ_SETUP@1234"
con.CommandTimeout = 0
con.Open conStr

' 1. Get the list of all tables currently on the Central Hub
Set rs = CreateObject("ADODB.Recordset")
sqlList = "SELECT s.name as sch, t.name as tbl " & _
          "FROM [" & HubServer & "]." & HubDB & ".sys.tables t " & _
          "JOIN [" & HubServer & "]." & HubDB & ".sys.schemas s ON t.schema_id = s.schema_id"

rs.Open sqlList, con

cntr = 0
While Not rs.EOF
    cntr = cntr + 1
    
    ' Visible Echo in CMD (exactly how you requested)
    WScript.Echo "CMD /C .\SyncMissingTables.bat [" & HubServer & "] " & HubDB & " " & LocalDB & " " & rs("sch") & " " & rs("tbl")
    
    ' Construct hidden arguments for the Batch File
    args = """" & HubServer & """ """ & HubDB & """ """ & LocalDB & """ """ & rs("sch") & """ """ & rs("tbl") & """"
    
    ' Fire and Forget (0 = Hidden, False = Background)
    wshell.Run "CMD /C .\SyncMissingTables.bat " & args, 0, False
    
    rs.MoveNext
Wend

endTime = Timer ' End the clock

WScript.Echo vbCrLf & "================================================="
WScript.Echo "   PROCESS COMPLETE"
WScript.Echo "   Total background tasks launched: " & cntr
WScript.Echo "   End Time:   " & Now()
WScript.Echo "   Total Time: " & Round(endTime - startTime, 2) & " seconds"
WScript.Echo "================================================="

rs.Close
con.Close
Set rs = Nothing
Set con = Nothing
Set wshell = Nothing