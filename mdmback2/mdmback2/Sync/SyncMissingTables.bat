@echo off
REM %1=SourceLinkedServer %2=SourceDB %3=TargetDB %4=Schema %5=Table
sqlcmd -S LNSQLAGL -U VMJ_SETUP -P VMJ_SETUP@1234 -d MDM -b -Q "EXEC [dbo].[usp_ReplicateSingleTable_Worker] @SourceLinkedServer=N'[%~1]', @SourceDB=N'%~2', @TargetDB=N'%~3', @CurrentSchema=N'%~4', @CurrentName=N'%~5'"
exit /b






