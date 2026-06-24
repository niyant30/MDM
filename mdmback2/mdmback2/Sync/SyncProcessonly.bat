@echo off
echo "start"
sqlcmd -S VHZDLQA\DWHDBQA2K22 -U VMJ_SETUP -P VMJ_SETUP@1234 -d MDM -Q "EXEC dbo.uspExecuteSynchTable '%1','%2','%3','%4','%5 %6'"
echo "end"