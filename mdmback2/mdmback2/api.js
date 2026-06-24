require('dotenv').config();
const express = require('express');
const sql = require('mssql');

const router = express.Router();
const { exec } = require('child_process'); 
const cron = require('node-cron');
const notifier = require('node-notifier'); 
const axios = require('axios');
const webpush = require('web-push');
const fs = require('fs');
const path = require('path');
const publicVapidKey = 'BDwX6uft9DY5D7PrZ6V9wFJp2IJSGc99FvsV25EE83flxu3WDFkXZE6EwB2zg5Pc-C5xDDS7wg7UzCSkOCB7aPY';
const privateVapidKey = 'b32BtnxkXc3woh0wtjuTOYzMvcB2lBqsSto0iGBWgIY';

webpush.setVapidDetails('mailto:admin@lthed.com', publicVapidKey, privateVapidKey);
const SUBSCRIPTIONS_FILE = path.join(__dirname, 'subscriptions.json');



// ---------------------------------------------------------
// 1. CONFIGURATION
// ---------------------------------------------------------
const APP_CONFIG = {
    'qa': {
        mdmServer: 'VHZDLQA\\DWHDBQA2K22',
        linkToIEMQS: '[PHZPDIEMQSDBPOC\\PHZPDSQL2K16]',
        linkToCORE:  '[VHZPDSQLDEV\\VHZSQL2K16QA]', 
        dbNames: { iemqs: '[iemqs4_0_qa]', erpln: '[lnappqa4db]', ecom: '[miss_app]' }
    },
    'development': {
        mdmServer: 'VHZDLDEV\\DWHDBDEV2K22',
        linkToIEMQS: '[PHZPDIEMQSDBPOC\\PHZPDSQL2K16]', 
        linkToCORE:  '[VHZDVSQLDEV\\VHZDVSQL2K16]',
        dbNames: { iemqs: '[iemqs4_0_dev]', erpln: '[lnappdv1db]', ecom: '[misc_app]' }
    },
    'production': {
        mdmServer: 'VHZPDDWH.lthed.com\\LNDBWH',
        linkToIEMQS: '[AGIEMQS]',
        linkToCORE:  '[LNSQLAGL]',
        dbNames: { iemqs: '[iemqs_prod]', erpln: '[lnapppddb]', ecom: '[miss_app]' }
    },
    'staging': {
        mdmServer: 'phzpdsolr\\HE3DEXP',
        linkToIEMQS:'',
        linkToCORE:'',
        dbNames: {}
    }
};

// ---------------------------------------------------------
// 2. SERVER REGISTRY
// ---------------------------------------------------------
// ---------------------------------------------------------
// 2. SERVER REGISTRY
// 🟢 FIXED: Variable names now match the .env exactly
// ---------------------------------------------------------
const SERVER_REGISTRY = {
     'VHZDLQA\\DWHDBQA2K22': {
        user: process.env.MDM_QA_USER, 
        password: process.env.MDM_QA_PASS,
        server: process.env.MDM_QA_HOST, 
        port: 1433, 
        database: 'MDM',
        options: { encrypt: true, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    'VHZDLDEV\\DWHDBDEV2K22': {
        user: process.env.MDM_DEV_USER, 
        password: process.env.MDM_DEV_PASS,
        server: process.env.MDM_DEV_HOST, 
        port: 1433, 
        database: 'MDM',
        options: { encrypt: true, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    'VHZPDDWH\\LNDBWH': {
        user: process.env.MDM_PROD_USER, 
        password: process.env.MDM_PROD_PASS,
        server: process.env.MDM_PROD_HOST, 
        port: 1433, 
        database: 'MDM',
        options: { encrypt: true, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    'VHZPDSQLDEV\\VHZSQL2K16QA': {
        user: process.env.SRC_QA_USER, 
        password: process.env.SRC_QA_PASS,
        server: process.env.SRC_QA_HOST, 
        port:1434,
        options: { 
            encrypt: false, 
            trustServerCertificate: true, 
            useUTC: false
        },
        database: 'MDM'
    },
    'PHZPDIEMQSDBPOC\\PHZPDSQL2K16': {
        user: process.env.SRC_IEMQS_USER, password: process.env.SRC_IEMQS_PASS,
        server: process.env.SRC_IEMQS_HOST, port: 1433, database: process.env.DB_NAME,
        options: { encrypt: false, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    // DEV
    'VHZDVSQLDEV\\VHZDVSQL2K16': {
        user: process.env.SRC_DEV_USER, password: process.env.SRC_DEV_PASS,
        server: process.env.SRC_DEV_HOST, port: 1433, database: process.env.DB_NAME,
        options: { encrypt: false, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
        
    },
    // PROD
    'LNSQLAGL': {
        user: process.env.PROD_ERPLN_USER, password: process.env.PROD_ERPLN_PASS,
        server: process.env.PROD_ERPLN_HOST, port: 1433, database: process.env.DB_NAME,
        options: { encrypt: false, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    'LS2K16': {
        user: process.env.PROD_ECOM_USER, password: process.env.PROD_ECOM_PASS,
        server: process.env.PROD_ECOM_HOST, port: 1433, database: process.env.DB_NAME,
        options: { encrypt: false, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    'AGIEMQS': {
        user: process.env.PROD_IEMQS_USER, password: process.env.PROD_IEMQS_PASS,
        server: process.env.PROD_IEMQS_HOST, port: 1433, database: process.env.DB_NAME,
        options: { encrypt: false, trustServerCertificate: true, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    },
    'phzpdsolr\\HE3DEXP':{
         user: process.env.MDM_STG_USER, password: process.env.MDM_STG_PASS,
        server: process.env.MDM_STG_HOST, port: 1433, database: process.env.DB_NAME,
        options: { encrypt: false, trustServerCertificate: false, useUTC: false },
        requestTimeout: 0, 
        connectionTimeout: 30000 
    }
};

function sendWindowsAlert(title, message) {
    notifier.notify({
        title: title,
        message: message,
        sound: true, // Plays the Windows error chime
        wait: true,  // Wait for user to click it
        appID: 'L&T MDM System'
    });
}

// ---------------------------------------------------------
// 3. CONNECTION MANAGER
// ---------------------------------------------------------
const activePools = {};

async function connectToSpecificServer(serverName) {
    if (!serverName) throw new Error("Server Name is required.");
    
    // Normalize name
    let cleanName = serverName.replace('.lthed.com', '');
    
    if (activePools[cleanName]) return activePools[cleanName];

    // Safety: Do NOT default to QA if server is unknown. Fail loudly.
    const config = SERVER_REGISTRY[cleanName];

    if (!config) throw new Error(`Configuration not found in registry for: ${cleanName}`);

    console.log(`🔌 Attempting connection to: ${cleanName}...`);
    try {
        const pool = new sql.ConnectionPool(config);
        const connected = await pool.connect();
        activePools[cleanName] = connected; 
        console.log(`✅ Connection Successful to: ${cleanName}`);
        return connected;
    } catch (err) {
        console.error(`❌ Connection failed for ${cleanName}`, err.message);
        throw err;
    }
}

// 🟢 HELPER: Send Professional Alert to MS Teams
async function sendTeamsAlert(title, message) {
    const webhookUrl = process.env.TEAMS_WEBHOOK_URL;
    if (!webhookUrl) return; // Skip if no URL is configured in .env

    try {
        await axios.post(webhookUrl, {
            "@type": "MessageCard",
            "@context": "http://schema.org/extensions",
            "themeColor": "D32F2F", // 🔴 Red color for errors
            "summary": title,
            "sections":[{
                "activityTitle": `🚨 **${title}**`,
                "text": message,
                "markdown": true
            }]
        });
        console.log('✅ Teams alert sent successfully.');
    } catch (e) {
        console.error('❌ Failed to send Teams alert:', e.message);
    }
}

// ---------------------------------------------------------
// 1. ROUTE TO SAVE BROWSER SUBSCRIPTIONS
// ---------------------------------------------------------
router.post('/api/mdm/subscribe', async (req, res) => {
    try {
        const { psno, subscription } = req.body;
        const pool = await connectToSpecificServer('VHZPDDWH\\LNDBWH'); // Central DB

        // Save the subscription to the database
        await pool.request()
            .input('psno', sql.VarChar, psno)
            .input('endpoint', sql.NVarChar, subscription.endpoint)
            .input('p256dh', sql.VarChar, subscription.keys.p256dh)
            .input('auth', sql.VarChar, subscription.keys.auth)
            .query(`
                -- Delete old sub for this user if exists, then insert new
                DELETE FROM [MDM].[dbo].[tblPushSubscriptions] WHERE PSNO = @psno;
                INSERT INTO [MDM].[dbo].[tblPushSubscriptions] (PSNO, Endpoint, P256dh, Auth)
                VALUES (@psno, @endpoint, @p256dh, @auth);
            `);

        res.status(201).json({ success: true });
    } catch (err) {
        console.error('Subscription error:', err);
        res.status(500).json({ error: 'Failed to save subscription' });
    }
});

// ---------------------------------------------------------
// 2. HELPER TO BROADCAST TO ALL ADMINS
// ---------------------------------------------------------
// async function broadcastPushNotification(title, message) {
//     try {
//         const pool = await connectToSpecificServer('VHZPDDWH\\LNDBWH');
        
//         // Get all saved subscriptions
//         const result = await pool.request().query(`SELECT * FROM [MDM].[dbo].[tblPushSubscriptions]`);
//         const subscriptions = result.recordset;
//          const targetUrl = (process.env.FRONTEND_URL || 'http://localhost:4200/mdmapp') + '/dashboard';

//         const payload = JSON.stringify({
//             notification: {
//                 title: title,
//                 body: message,
//                 icon: '/assets/LT.ICO', // Your L&T Logo
//                 vibrate: [100, 50, 100],
//                 data: { url: targetUrl } // Where click takes them
//             }
//         });

//         // Send to every admin
//         for (const sub of subscriptions) {
//             const pushSub = {
//                 endpoint: sub.Endpoint,
//                 keys: { p256dh: sub.P256dh, auth: sub.Auth }
//             };
            
//             webpush.sendNotification(pushSub, payload).catch(err => {
//                 console.error('Failed to send to a user (they may have revoked permission).');
//             });
//         }
//     } catch (e) {
//         console.error('Broadcast Error:', e);
//     }
// }

async function broadcastPushNotification(title, message) {
    try {
        // ... (Keep your existing DB lookup and payload setup) ...
        const pool = await connectToSpecificServer('VHZPDDWH\\LNDBWH');
        
        // Get all saved subscriptions
        const result = await pool.request().query(`SELECT * FROM [MDM].[dbo].[tblPushSubscriptions]`);
        const subscriptions = result.recordset;
        const targetUrl = (process.env.FRONTEND_URL || 'http://localhost:4200/mdmapp') + '/dashboard';

        const payload = JSON.stringify({
            notification: {
                title: title,
                body: message,
                icon: '/assets/LT.ICO', // Your L&T Logo
                vibrate: [100, 50, 100],
                data: { url: targetUrl } // Where click takes them
            }
        });

        // Send to every admin
        for (const sub of subscriptions) {
            const pushSub = {
                endpoint: sub.Endpoint,
                keys: { p256dh: sub.P256dh, auth: sub.Auth }
            };
            
            // 🟢 Pass the proxy agent in the options
            const options = {
                agent: proxyAgent
            };
            
            webpush.sendNotification(pushSub, payload, options).then(result => {
                console.log('✅ Push sent through proxy!');
            }).catch(err => {
                console.error('❌ Push Failed via Proxy. Details:', err);
            });
        }
    } catch (e) {
        console.error('Broadcast Error:', e);
    }
}

// 🟢 Update this in your Node.js routes
router.get('/api/mdm/auth/role/:psno', async (req, res) => {
    try {
        const { psno } = req.params;
        
        // 🟢 DYNAMIC SERVER SELECTION
        // Default to 'qa' if Angular doesn't pass an environment
        const envKey = (req.query.env || 'qa').toLowerCase();
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        const mdmHost = config.mdmServer; 

        console.log(`🔐 Checking Auth Role for PS: ${psno} on Server: ${mdmHost}`);

        const query = `
            SELECT 
            CASE 
                WHEN EXISTS (
                    SELECT 1 
                    FROM [DATALAKE_TOOLS].[sap].[tblUserAccess]
                    WHERE PSNO = @psno
                        AND IsActive = 1
                        AND MDMAccess = 1
                        AND IsAdmin = 1
                )
                THEN 'ADMIN'
                ELSE 'USER'
            END AS role
        `;

        // 🟢 Connect dynamically to QA, DEV, or PROD based on envKey
        const pool = await connectToSpecificServer(mdmHost); 

        const result = await pool.request()
            .input('psno', sql.VarChar, psno)
            .query(query);

        res.json({ role: result.recordset[0].role });

    } catch (err) {
        console.error('❌ Role check error:', err.message);
        res.json({ role: 'USER' }); // Default to USER on error so app doesn't crash
    }
});


    // ---------------------------------------------------------
// GET DATABASES (For Add Column / Add Table)
// ---------------------------------------------------------
// ---------------------------------------------------------
// GET DATABASES (Dynamic based on selected Server)
// ---------------------------------------------------------
router.get('/api/mdm/databases', async (req, res) => {
    try {
        // 🟢 FIX: Get the serverId from the frontend request
        const { serverId } = req.query;
        
        if (!serverId) {
            return res.status(400).json({ error: "Server ID is required to fetch databases" });
        }

        // Connect to the specific server selected in the UI
        const pool = await connectToSpecificServer(serverId);
        
        const query = `
            SELECT name 
            FROM sys.databases 
            WHERE name NOT IN ('master', 'tempdb', 'model', 'msdb') 
            ORDER BY name
        `;

        const result = await pool.request().query(query);
        
        // Return just the names as a simple array for easier frontend binding
        res.json(result.recordset.map(r => r.name)); 
    } catch (err) { 
        console.error('❌ Database Fetch Error:', err.message);
        res.status(500).json({ error: err.message }); 
    }
});



router.get('/api/mdm/table-details', async (req, res) => {
    try {
        const { primitiveId, serverId, environmentId } = req.query; 
        const envKey = (environmentId || 'qa').toLowerCase();
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        
        let query = '';
        let pool;

        console.log(`[${environmentId}] Request for ${primitiveId} on ${serverId}`);
        const mdmHost = config.mdmServer; 
        // --- NEW SWITCH LOGIC ---
        switch (primitiveId) {
            case 'MDM':
                
                pool = await connectToSpecificServer(mdmHost);

                query = `
                
                SELECT 
                NEWID() as id,
                'MDM' as sourceApp,
                a.ServerName as ServerName,      -- Added missing comma here
                a.TableName as tableName,
                a.SchemaName as [schema],
                a.TargetDBName as targetDb,
                a.DBName as [database],
                a.remarks as remarks,
                a.TableDescription as tableDescription,
                REPLACE(CONVERT(varchar(33), s.MaxBatchDate, 126), ' ', 'T') + 'Z' AS BatchDate,
                REPLACE(CONVERT(varchar(33), s.MaxStartDate, 126), ' ', 'T') + 'Z' AS StartDate,
                s.MaxEndDate as MDMLastUpdated   -- Removed trailing comma here
                FROM [MDM].dbo.tblTablesDetailsMDM a
                LEFT JOIN (
                    SELECT TableName, SchemaName, MAX(BatchDate) as MaxBatchDate, 
                       MAX(StartDate) as MaxStartDate, MAX(EndDate) as MaxEndDate
                    FROM [MDM].[dbo].[tblDataWH_SyncTime]
                    GROUP BY TableName, SchemaName
                ) s ON REPLACE(REPLACE(a.TableName, '[',''),']','') = REPLACE(REPLACE(s.TableName, '[',''),']','')
                   AND REPLACE(REPLACE(a.SchemaName, '[',''),']','') = REPLACE(REPLACE(s.SchemaName, '[',''),']','')
                   
                `;
                console.log()
                break;

            case 'ECOM':
                pool = await connectToSpecificServer(serverId);
                query = `
                   SELECT 
                NEWID() as id,
                'MDM' as sourceApp,
                a.ServerName as ServerName,      -- Added missing comma here
                a.TableName as tableName,
                a.TargetDBName as targetDb,
                a.SchemaName as [schema],
                a.DBName as [database],
                a.remarks as remarks,
                a.TableDescription as tableDescription,
                REPLACE(CONVERT(varchar(33), s.MaxBatchDate, 126), ' ', 'T') + 'Z' AS BatchDate,
                REPLACE(CONVERT(varchar(33), s.MaxStartDate, 126), ' ', 'T') + 'Z' AS StartDate,
                s.MaxEndDate as MDMLastUpdated   
                FROM [MDM].dbo.tblTablesDetailsMDM a
                LEFT JOIN (
                    SELECT TableName, SchemaName, MAX(BatchDate) as MaxBatchDate, 
                       MAX(StartDate) as MaxStartDate, MAX(EndDate) as MaxEndDate
                    FROM [MDM].[dbo].[tblDataWH_SyncTime]
                    GROUP BY TableName, SchemaName
                ) s ON REPLACE(REPLACE(a.TableName, '[',''),']','') = REPLACE(REPLACE(s.TableName, '[',''),']','')
                   AND REPLACE(REPLACE(a.SchemaName, '[',''),']','') = REPLACE(REPLACE(s.SchemaName, '[',''),']','')
                WHERE REPLACE(REPLACE(a.ServerName, '[',''),']','') = REPLACE(REPLACE('[${serverId}]', '[',''),']','')
                `;
                break;

            case 'ERPLN':
                pool = await connectToSpecificServer(serverId);
                query = `SELECT 
                NEWID() as id,
                'MDM' as sourceApp,
                a.ServerName as ServerName,      -- Added missing comma here
                a.TableName as tableName,
                a.SchemaName as [schema],
                a.TargetDBName as targetDb,
                a.DBName as [database],
                a.remarks as remarks,
                a.TableDescription as tableDescription,
                REPLACE(CONVERT(varchar(33), s.MaxBatchDate, 126), ' ', 'T') + 'Z' AS BatchDate,
                REPLACE(CONVERT(varchar(33), s.MaxStartDate, 126), ' ', 'T') + 'Z' AS StartDate,
                s.MaxEndDate as MDMLastUpdated 
                FROM [MDM].dbo.tblTablesDetailsMDM a
                LEFT JOIN (
                    SELECT TableName, SchemaName, MAX(BatchDate) as MaxBatchDate, 
                       MAX(StartDate) as MaxStartDate, MAX(EndDate) as MaxEndDate
                    FROM [MDM].[dbo].[tblDataWH_SyncTime]
                    GROUP BY TableName, SchemaName
                ) s ON REPLACE(REPLACE(a.TableName, '[',''),']','') = REPLACE(REPLACE(s.TableName, '[',''),']','')
                   AND REPLACE(REPLACE(a.SchemaName, '[',''),']','') = REPLACE(REPLACE(s.SchemaName, '[',''),']','')
                WHERE REPLACE(REPLACE(a.ServerName, '[',''),']','') = REPLACE(REPLACE('[${serverId}]', '[',''),']','')
                `;
                break;

            case 'IEMQS':
                pool = await connectToSpecificServer(serverId);
                query = `
                SELECT 
                NEWID() as id,
                'MDM' as sourceApp,
                a.ServerName as ServerName,      -- Added missing comma here
                a.TableName as tableName,
                a.SchemaName as [schema],
                a.TargetDBName as targetDb,
                a.DBName as [database],
                a.remarks as remarks,
                a.TableDescription as tableDescription,
                REPLACE(CONVERT(varchar(33), s.MaxBatchDate, 126), ' ', 'T') + 'Z' AS BatchDate,
                REPLACE(CONVERT(varchar(33), s.MaxStartDate, 126), ' ', 'T') + 'Z' AS StartDate,
                s.MaxEndDate as MDMLastUpdated 
                FROM [MDM].dbo.tblTablesDetailsMDM a
                LEFT JOIN (
                    SELECT TableName, SchemaName, MAX(BatchDate) as MaxBatchDate, 
                       MAX(StartDate) as MaxStartDate, MAX(EndDate) as MaxEndDate
                    FROM [MDM].[dbo].[tblDataWH_SyncTime]
                    GROUP BY TableName, SchemaName
                ) s ON REPLACE(REPLACE(a.TableName, '[',''),']','') = REPLACE(REPLACE(s.TableName, '[',''),']','')
                   AND REPLACE(REPLACE(a.SchemaName, '[',''),']','') = REPLACE(REPLACE(s.SchemaName, '[',''),']','')
                WHERE REPLACE(REPLACE(a.ServerName, '[',''),']','') = REPLACE(REPLACE('[${serverId}]', '[',''),']','')
                `;
                break;

            default:
                return res.json([]);
        }

        // Execute query on the pool determined by the switch
        const result = await pool.request()
            .input('srv', sql.VarChar, serverId)
            .query(query);

        const formattedData = result.recordset.map(row => ({
            ...row,
            syncstatus: row.MDMLastUpdated >= row.sourceLastUpdated ? 'Synced' : 'Not Synced',
            synced: 'Sync Now'
        }));

        res.json(formattedData);

    } catch (err) {
        console.error('❌ Query Failed:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ---------------------------------------------------------
// DROPDOWNS
// ---------------------------------------------------------
// router.get('/api/mdm/systems', async (req, res) => {
//     try {
//         const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
//         const result = await pool.request().query(`SELECT DISTINCT system_name as id, system_name as name FROM [MDM].[dbo].[server_details] ORDER BY system_name`);
//         res.json(result.recordset);
//     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// });

// router.get('/api/mdm/environments', async (req, res) => {
//     try {
//         const { systemId } = req.query;
//         const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
//         const result = await pool.request().input('sys', sql.VarChar, systemId).query(`SELECT DISTINCT environment as id, environment as name FROM [MDM].[dbo].[server_details] WHERE system_name = @sys ORDER BY environment`);
//         res.json(result.recordset);
//     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// });

// // router.get('/api/mdm/servers', async (req, res) => {
// //     try {
// //         const { systemId, environmentId } = req.query;
// //         const pool = await connectToSpecificServer('VHZPDSQLDEV\\VHZSQL2K16QA');
        
// //         const result = await pool.request().input('sys', sql.VarChar, systemId).input('env', sql.VarChar, environmentId).query(`SELECT DISTINCT server_name as id, server_name as name FROM [MDM].[dbo].[server_details] WHERE system_name = @sys AND environment = @env`);
// //         res.json(result.recordset);
// //     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// // });
// router.get('/api/mdm/servers', async (req, res) => {
//     try {
//         let { systemId, environmentId } = req.query;

//         // 🟢 FIX 1: Catch Angular sending the literal word "null" or "undefined"
//         if (systemId === 'null' || systemId === 'undefined' || systemId === '') systemId = null;
//         if (environmentId === 'null' || environmentId === 'undefined' || environmentId === '') environmentId = null;

//         const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
        
//         let query = `SELECT DISTINCT server_name as id, server_name as name FROM [MDM].[dbo].[server_details]`;
        
//         // 🟢 FIX 2: Only apply WHERE if they are truly populated
//         if (systemId && environmentId) {
//             query += ` WHERE system_name = @sys AND environment = @env ORDER BY server_name`;
//         } else {
//             query += ` ORDER BY server_name`;
//         }

//         const result = await pool.request()
//             .input('sys', sql.VarChar, systemId)
//             .input('env', sql.VarChar, environmentId)
//             .query(query);
            
//         res.json(result.recordset);
//     } catch (err) { 
//         console.error('Server Dropdown Error:', err);
//         res.status(500).json({ error: 'DB Error' }); 
//     }
// });


// ---------------------------------------------------------
// DROPDOWNS (Dynamically routes to QA/DEV/PROD with Debugging)
// ---------------------------------------------------------
router.get('/api/mdm/check', async (req, res) => {
    // 1. Log incoming request and environment
    const envKey = (process.env.NODE_ENV || 'qa').toLowerCase();
    console.log(`\n[API HIT] GET /api/mdm/systems | NODE_ENV: ${envKey}`);
    
    try {
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        console.log(`[API DBG] Trying to connect to MDM Server: ${config.mdmServer}`);
        
        res.json(config);
    } catch (err) { 
        // 2. Log exact failure reason to terminal
        console.error('❌ [API ERROR] Systems Dropdown Failed:', err.message);
        
        // 3. Send exact error message to Angular (Check Network Tab F12)
        res.status(500).json({ error: 'DB Error', details: err.message }); 
    }
});

router.get('/api/mdm/systems', async (req, res) => {
    // 1. Log incoming request and environment
    const envKey = (process.env?.NODE_ENV || 'qa').toLowerCase();
    console.log(`\n[API HIT] GET /api/mdm/systems | NODE_ENV: ${envKey}`);
    
    try {
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        console.log(`[API DBG] Trying to connect to MDM Server: ${config.mdmServer}`);
        
        const pool = await connectToSpecificServer(config.mdmServer);
        const result = await pool.request().query(`SELECT DISTINCT system_name as id, system_name as name FROM [MDM].[dbo].[server_details] ORDER BY system_name`);
        
        console.log(`[API SUCCESS] Returned ${result.recordset.length} systems.`);
        res.json(result.recordset);
    } catch (err) { 
        // 2. Log exact failure reason to terminal
        console.error('❌ [API ERROR] Systems Dropdown Failed:', err.message);
        
        // 3. Send exact error message to Angular (Check Network Tab F12)
        res.status(500).json({ error: 'DB Error', details: err.message }); 
    }
});

router.get('/api/mdm/environments', async (req, res) => {
    const { systemId } = req.query;
    const envKey = (process.env.NODE_ENV || 'qa').toLowerCase();
    console.log(`\n[API HIT] GET /api/mdm/environments | System: ${systemId} | NODE_ENV: ${envKey}`);
    
    try {
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        console.log(`[API DBG] Target Server: ${config.mdmServer}`);

        const pool = await connectToSpecificServer(config.mdmServer);
        const result = await pool.request().input('sys', sql.VarChar, systemId).query(`SELECT DISTINCT environment as id, environment as name FROM [MDM].[dbo].[server_details] WHERE system_name = @sys ORDER BY environment`);
        
        console.log(`[API SUCCESS] Returned ${result.recordset.length} environments.`);
        res.json(result.recordset);
    } catch (err) { 
        console.error('❌ [API ERROR] Environments Dropdown Failed:', err.message);
        res.status(500).json({ error: 'DB Error', details: err.message }); 
    }
});

router.get('/api/mdm/servers', async (req, res) => {
    let { systemId, environmentId } = req.query;
    const envKey = (process.env.NODE_ENV || 'qa').toLowerCase();
    console.log(`\n[API HIT] GET /api/mdm/servers | System: ${systemId} | Env: ${environmentId} | NODE_ENV: ${envKey}`);

    try {
        if (systemId === 'null' || systemId === 'undefined' || systemId === '') systemId = null;
        if (environmentId === 'null' || environmentId === 'undefined' || environmentId === '') environmentId = null;

        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        console.log(`[API DBG] Target Server: ${config.mdmServer}`);

        const pool = await connectToSpecificServer(config.mdmServer);
        
        let query = `SELECT DISTINCT server_name as id, server_name as name FROM [MDM].[dbo].[server_details]`;
        if (systemId && environmentId) {
            query += ` WHERE system_name = @sys AND environment = @env ORDER BY server_name`;
        } else {
            query += ` ORDER BY server_name`;
        }

        const result = await pool.request()
            .input('sys', sql.VarChar, systemId)
            .input('env', sql.VarChar, environmentId)
            .query(query);
            
        console.log(`[API SUCCESS] Returned ${result.recordset.length} servers.`);
        res.json(result.recordset);
    } catch (err) { 
        console.error('❌ [API ERROR] Server Dropdown Failed:', err.message);
        res.status(500).json({ error: 'DB Error', details: err.message }); 
    }
});
/**
 * GET /api/mdm/logs
 * Fetches the latest 200 synchronization logs
 */
// router.get('/api/mdm/logs', async (req, res) => {
//     try {
//         const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22'); 
//         const query = `
//             SELECT TOP 1000 
//                 ServerName, 
//                 DBName, 
//                 SchemaName, 
//                 TableName, 
//                 BatchDate, 
//                 LogTime, 
//                 Message
//             FROM [MDM].[dbo].[tblSPCalledLog]
//             ORDER BY LogTime DESC
//         `;
//         const result = await pool.request().query(query);
        
//         // 🟢 Debug: Log the first row to the Node console to see the keys
//         if (result.recordset.length > 0) {
//             console.log("First log entry keys:", Object.keys(result.recordset[0]));
//         }

//         res.json(result.recordset);
//     } catch (err) { 
//         res.status(500).json({ error: err.message }); 
//     }
// });


// ---------------------------------------------------------
// GET LOGS (Dynamic based on UI selection)
// ---------------------------------------------------------
router.get('/api/mdm/logs', async (req, res) => {
    try {
        const { environmentId, serverId } = req.query;
        
        const envKey = (environmentId || 'qa').toLowerCase();
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];
        
        // 🟢 DYNAMIC LOGIC: If the UI passes a specific server, use it. 
        // Otherwise, fallback to the Central MDM server for that environment.
        const targetServer = serverId || config.mdmServer;

        const pool = await connectToSpecificServer(targetServer); 
        
        // Added IF DB_ID check so it doesn't crash if a server doesn't have the MDM DB yet
        const query = `
            IF DB_ID('MDM') IS NOT NULL AND OBJECT_ID('[MDM].[dbo].[tblSPCalledLog]', 'U') IS NOT NULL
            BEGIN
                SELECT TOP 1000 
                    ServerName, DBName, SchemaName, TableName, BatchDate, LogTime, Message
                FROM [MDM].[dbo].[tblSPCalledLog]
                ORDER BY LogTime DESC
            END
        `;

        const result = await pool.request().query(query);

        // Prevent browser caching
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');

        res.json(result.recordset ||[]);
    } catch (err) { 
        console.error('❌ Failed to fetch logs:', err.message);
        res.status(500).json({ error: err.message }); 
    }
});
// ---------------------------------------------------------
// TABLE CREATION
// ---------------------------------------------------------
// router.post('/api/mdm/tables', async (req, res) => {
//     try {
//         const { database, schema, tableName, columns, serverId } = req.body;
//         const pool = await connectToSpecificServer(serverId || 'VHZPDSQLDEV\\VHZSQL2K16QA');

//         const colDefs = columns.map(c => {
//             let def = `[${c.name}] ${c.type}`;
//             if (c.length && !['INT','DATE','BIT','DATETIME'].includes(c.type.toUpperCase())) def += `(${c.length})`;
//             def += c.nullable ? ' NULL' : ' NOT NULL';
//             if (c.pk) def += ' PRIMARY KEY';
//             return def;
//         }).join(', ');

//         const createQuery = `USE [${database}]; CREATE TABLE [${schema}].[${tableName}] (${colDefs});`;
//         await pool.request().query(createQuery);
//         res.json({ success: true, message: `Table ${tableName} created` });
//     } catch (err) { res.status(500).json({ error: err.message }); }
// });
// POST: Create and Sync a Specific Table using the View-based logic
// router.post('/api/mdm/create-table-automated', async (req, res) => {
//     try {
//         const { systemId, environmentId, tableName, targetDB, schema, ServerName } = req.body;

//         // 1. Get Environment Config
//         const envKey = (environmentId || 'qa').toLowerCase();
//         const config = APP_CONFIG[envKey];
//         const mdmHost = config.mdmServer;

//         // 2. Determine Source Server and Source DB based on selection
//         // Logic: If syncing TO IEMQS, source is CORE. If syncing TO CORE, source is IEMQS.
//         const sourceLinkedServer = (systemId === 'IEMQS') ? config.linkToCORE : config.linkToIEMQS;
//         const sourceDB = (systemId === 'IEMQS') ? config.dbNames.erpln : config.dbNames.iemqs;

//         console.log(`🚀 Automated Table Creation: ${tableName} on ${mdmHost}`);

//         const pool = await connectToSpecificServer(mdmHost);
//         const request = pool.request();
//         request.requestTimeout = 0; // Set to 0 for long table creation/sync tasks

//         // 3. Execute the SP with the required parameters
//         await request
//             .input('SourceLinkedServer', sql.NVarChar, ServerName)
//             .input('SourceDB', sql.NVarChar, [database])
//             .input('TargetDB', sql.NVarChar, targetDB)
//             .input('SourceSchema', sql.NVarChar, schema || 'dbo')
//             .input('TableName', sql.NVarChar, tableName)
//             .input('TableDescription', sql.NVarChar, req.body.description) 
//             .execute('[dbo].[usp_SpecificTableCreateAndSyncTables]');

//         res.json({ success: true, message: `Table ${tableName} created and synced successfully on ${mdmHost}.` });

//     } catch (err) {
//         console.error('❌ Automated Table Sync Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

router.post('/api/mdm/create-table-automated', async (req, res) => {
    try {
        const { 
            serverId,           // Target Server to connect to
            SourceLinkedServer, // @SourceLinkedServer
            SourceDB,           // @SourceDB
            TargetDB,           // @TargetDB
            SourceSchema,       // @SourceSchema
            TableName,          // @TableList
            TableDescription    // @TableDescription
        } = req.body;

        const pool = await connectToSpecificServer(serverId);
        const request = pool.request();
        request.requestTimeout = 0; 

        await request
            .input('SourceLinkedServer', sql.NVarChar, SourceLinkedServer)
            .input('SourceDB',           sql.NVarChar, SourceDB)
            .input('TargetDB',           sql.NVarChar, TargetDB)
            .input('SourceSchema',       sql.NVarChar, SourceSchema || 'dbo')
            .input('TableList',          sql.NVarChar, TableName)
            .input('TableDescription',   sql.NVarChar, TableDescription)
            .execute('[dbo].[usp_SpecificTableCreateAndSyncTables]');
        console.log(`Table ${TableName} created and synced successfully.`)
        res.json({ success: true, message: `Table ${TableName} created and synced successfully.` });

    } catch (err) {
        console.error(`${TableName} ${err} `)
        res.status(500).json({ error: err.message });
    }
});

// ---------------------------------------------------------
// SYNC LOGIC (Updated to match your SQL Framework)
// ---------------------------------------------------------
function getBatchDateTime() {
    return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

// 1. SYNC SINGLE TABLE (Fixed Mapping)
// router.post('/api/mdm/sync-table', async (req, res) => {
//     try {
//         // Destructure from req.body (Ensure these match your Angular service keys)
//         const { tableName, serverId, database, schema } = req.body;
        
//         if (!tableName) return res.status(400).json({ error: 'Table Name is required' });

//         const pool = await connectToSpecificServer(serverId);
        
//         // 🟢 FIX 1: Create the request object properly
//         const request = pool.request();
//         request.requestTimeout = 0; // Infinite timeout for long merges

//         console.log(`🔄 Syncing table: ${tableName} on ${serverId}...`);

//         // 🟢 FIX 2: input names MUST match SQL Procedure parameters exactly
//         // SQL Params are: @TableName, @SourceDBName, @SchemaName
//         await request
//             .input('TableName', sql.NVarChar, tableName)
//             .input('SourceDBName', sql.NVarChar, database || null) // Mapping 'database' to '@SourceDBName'
//             .input('SchemaName', sql.NVarChar, schema || null)     // Mapping 'schema' to '@SchemaName'
//             .execute('[MDM].[dbo].[usp_SyncSpecificTable]');

//         // 🟢 FIX 3: Dynamic string logging
//         res.json({ success: true, message: `Sync completed for ${database}.${schema}.${tableName}` });

//     } catch (err) {
//         console.error('❌ Sync Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// ---------------------------------------------------------
// 1. SYNC SINGLE TABLE (With Omni-Server Broadcast for MDM)
// ---------------------------------------------------------
// router.post('/api/mdm/sync-table', async (req, res) => {
//     try {
//         // 🟢 Added environmentId to the payload
//         const { tableName, serverId, database, schema, environmentId } = req.body;
        
//         if (!tableName) return res.status(400).json({ error: 'Table Name is required' });

//         const envKey = (environmentId || 'qa').toLowerCase();
//         const config = APP_CONFIG[envKey];
//         if (!config) throw new Error(`Environment config not found for: ${envKey}`);

//         // Get Central MDM Server to compare
//         const centralMdmServer = config.mdmServer;
//         // const currentServerClean = (serverId || '').replace(/[\[\]]/g, '').replace('.lthed.com', '').toLowerCase();
//         // const centralMdmClean = centralMdmServer.replace(/[\[\]]/g, '').replace(/\\.*/, '').toLowerCase();
//          const normalizeName = (name) => (name || '').replace(/[\[\]]/g, '').replace('.lthed.com', '').toLowerCase();
        
//         const currentServerClean = normalizeName(serverId);
//         const centralMdmClean = normalizeName(centralMdmServer);
//         // =========================================================
//         // CASE 1: TRIGGERED FROM CENTRAL MDM (Broadcast Sync)
//         // =========================================================
//         if (currentServerClean.includes(centralMdmClean)) {
//             console.log(`🌐 Omni-Sync Triggered for[${tableName}]. Syncing across ALL servers in ${envKey.toUpperCase()}...`);
            
//             const mdmPool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
            
//             // Get all sub-servers for this environment
//             const serverListResult = await mdmPool.request()
//                 .input('env', sql.VarChar, envKey)
//                 .query(`SELECT DISTINCT server_name FROM [MDM].[dbo].[server_details] WHERE environment = @env`);

//             let serversToSync = new Set(serverListResult.recordset.map(r => r.server_name));
//             serversToSync.add(centralMdmServer); // Ensure Central MDM is included

//             let successLogs = [];
//             let errorLogs =[];

//             // Loop through every server and execute the Sync SP
//             for (const srv of serversToSync) {
//                 try {
//                     console.log(`   🔄 Syncing on: ${srv}`);
//                     const pool = await connectToSpecificServer(srv);
//                     const request = pool.request();
//                     request.requestTimeout = 0; // Infinite timeout

//                     await request
//                         .input('TableName', sql.NVarChar, tableName)
//                         .input('SourceDBName', sql.NVarChar, database || null) 
//                         .input('SchemaName', sql.NVarChar, schema || null)      
//                         .execute('[MDM].[dbo].[usp_SyncSpecificTable]');
                    
//                     successLogs.push(srv);
//                 } catch (e) {
//                     console.error(`   ❌ Failed on ${srv}:`, e.message);
//                     errorLogs.push(`${srv}: ${e.message}`);
//                 }
//             }

//             if (successLogs.length === 0) {
//                 return res.status(500).json({ error: 'Failed to sync on all servers.', details: errorLogs });
//             }

//             return res.json({ 
//                 success: true, 
//                 message: `Table '${tableName}' synced successfully across ${successLogs.length} servers.`,
//                 errors: errorLogs.length > 0 ? errorLogs : undefined
//             });
//         } 
//         // =========================================================
//         // CASE 2: TRIGGERED FROM SUB-SERVER (Single Sync)
//         // =========================================================
//         else {
//             console.log(`🔄 Syncing table: ${tableName} solely on ${serverId}...`);
            
//             const pool = await connectToSpecificServer(serverId);
//             const request = pool.request();
//             request.requestTimeout = 0; 

//             await request
//                 .input('TableName', sql.NVarChar, tableName)
//                 .input('SourceDBName', sql.NVarChar, database || null) 
//                 .input('SchemaName', sql.NVarChar, schema || null)      
//                 .execute('[MDM].[dbo].[usp_SyncSpecificTable]');

//             return res.json({ success: true, message: `Table ${tableName} synced successfully on ${serverId}.` });
//         }

//     } catch (err) {
//         console.error('❌ Sync Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });
// ---------------------------------------------------------
// 1. SYNC SINGLE TABLE (Hub & Spoke Architecture)
// ---------------------------------------------------------
// router.post('/api/mdm/sync-table', async (req, res) => {
//     try {
//         const { tableName, serverId,targetDb, database, schema, environmentId } = req.body;
        
//         if (!tableName) return res.status(400).json({ error: 'Table Name is required' });

//         const envKey = (environmentId || 'qa').toLowerCase();
//         const config = APP_CONFIG[envKey];
//         if (!config) throw new Error(`Environment config not found for: ${envKey}`);

//         const centralMdmServer = config.mdmServer;
        
//         const normalizeName = (name) => (name || '').replace(/[\[\]]/g, '').replace('.lthed.com', '').toLowerCase();
        
//         const currentServerClean = normalizeName(serverId);
//         const centralMdmClean = normalizeName(centralMdmServer);

//         // =========================================================
//         // CASE 1: TRIGGERED FROM CENTRAL MDM (Omni-Sync)
//         // =========================================================
//         if (currentServerClean === centralMdmClean) {
//             console.log(`🌐 Omni-Sync Triggered for [${tableName}].`);
            
//             let successLogs = [];
//             let errorLogs =[];

//             // STEP A: Sync the Central MDM Server FIRST
//             console.log(`   🔄 STEP A: Syncing Central MDM (${centralMdmServer})...`);
//             try {
//                 const mdmPool = await connectToSpecificServer(centralMdmServer);
//                 const mdmRequest = mdmPool.request();
//                 mdmRequest.requestTimeout = 0;

//                 // Central MDM uses usp_SyncSpecificTable
//                 await mdmRequest
//                     .input('TableName', sql.NVarChar, tableName)
//                     .input('SourceDBName', sql.NVarChar, database || null) 
//                     .input('SchemaName', sql.NVarChar, schema || null)      
//                     .execute('[MDM].[dbo].[usp_SyncSpecificTable]'); 
                
//                 successLogs.push(`Central MDM (${centralMdmServer})`);
//             } catch (e) {
//                 console.error(`   ❌ Central MDM Sync Failed:`, e.message);
//                 return res.status(500).json({ error: 'Central MDM Sync failed. Aborting sub-server replication.', details: e.message });
//             }

//             // STEP B: Replicate to all Sub-Servers
//             console.log(`   🔄 STEP B: Replicating to Sub-Servers...`);
//             const configPool = await connectToSpecificServer(centralMdmServer);
//             const serverListResult = await configPool.request()
//                 .input('env', sql.VarChar, envKey)
//                 .query(`SELECT DISTINCT server_name FROM [MDM].[dbo].[server_details] WHERE environment = @env`);

//             // Filter out the Central MDM server so we only loop through sub-servers
//             const subServers = serverListResult.recordset
//                 .map(r => r.server_name)
//                 .filter(s => normalizeName(s) !== centralMdmClean);

//             // Determine the Source Linked Server for the sub-servers (which is the Central MDM)
//             // Note: You need to ensure the sub-servers have a Linked Server pointing back to the Central MDM.
//             // For this example, we assume the Linked Server name is the same as the Central MDM server name.
//             const sourceLinkedServerForSub = `[${centralMdmServer}]`; 
//             const sourceDBForSub = '[MDM_Data]'; // Or whatever your central MDM data DB is

//             for (const srv of subServers) {
//                 try {
//                     console.log(`      -> Replicating to: ${srv}`);
//                     const pool = await connectToSpecificServer(srv);
//                     const request = pool.request();
//                     request.requestTimeout = 0; 
//                       console.log(`      🛠️ DEBUG PARAMS FOR ${srv}:`, {
//                         SourceLinkedServer: sourceLinkedServerForSub,
//                         SourceDB: sourceDBForSub,
//                         TargetDB: targetDb || '[MDM_Data]',
//                         CurrentSchema: schema || 'dbo',
//                         CurrentName: tableName
//                     });
//                     // 🟢 FIX: Pass the correct parameters to usp_ReplicateSingleTable_Worker
//                     await request
//                         .input('SourceLinkedServer', sql.NVarChar, sourceLinkedServerForSub)
//                         .input('SourceDB', sql.NVarChar, sourceDBForSub)
//                         .input('TargetDB', sql.NVarChar, targetDb || '[MDM_Data]') // Target DB on the sub-server
//                         .input('CurrentSchema', sql.NVarChar, schema || 'dbo')
//                         .input('CurrentName', sql.NVarChar, tableName)
//                         .execute('[MDM].[dbo].[usp_ReplicateSingleTable_Worker]'); 
                    
//                     successLogs.push(srv);
//                 } catch (e) {
//                     console.error(`      ❌ Failed on ${srv}:`, e.message);
//                     errorLogs.push(`${srv}: ${e.message}`);
//                 }
//             }

//             return res.json({ 
//                 success: true, 
//                 message: `Table '${tableName}' synced to Central MDM and replicated to ${successLogs.length - 1} sub-servers.`,
//                 errors: errorLogs.length > 0 ? errorLogs : undefined
//             });
//         } 
//         // =========================================================
//         // CASE 2: TRIGGERED FROM SUB-SERVER (Single Replication)
//         // =========================================================
//         else {
//             console.log(`🔄 Replicating table: ${tableName} solely on Sub-Server ${serverId}...`);
            
//             const pool = await connectToSpecificServer(serverId);
//             const request = pool.request();
//             request.requestTimeout = 0; 

//             // Determine the Source Linked Server (Central MDM)
//             const sourceLinkedServerForSub = `[${centralMdmServer}]`; 
//             const sourceDBForSub = '[MDM_Data]'; // Or whatever your central MDM data DB is
            
//             // 🟢 FIX: Pass the correct parameters to usp_ReplicateSingleTable_Worker
//             await request
//                 .input('SourceLinkedServer', sql.NVarChar, sourceLinkedServerForSub)
//                 .input('SourceDB', sql.NVarChar, sourceDBForSub)
//                 .input('TargetDB', sql.NVarChar, targetDb || '[MDM_Data]') // Target DB on the sub-server
//                 .input('CurrentSchema', sql.NVarChar, schema || 'dbo')
//                 .input('CurrentName', sql.NVarChar, tableName)
//                 .execute('[MDM].[dbo].[usp_ReplicateSingleTable_Worker]'); 

//             return res.json({ success: true, message: `Table ${tableName} replicated successfully on ${serverId}.` });
//         }

//     } catch (err) {
//         console.error('❌ Sync Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// ---------------------------------------------------------
// 1. SYNC SINGLE TABLE (Hub & Spoke Architecture)
// ---------------------------------------------------------
router.post('/api/mdm/sync-table', async (req, res) => {
    try {
        const { tableName, serverId, targetDb, database, schema, environmentId } = req.body;
        
        if (!tableName) return res.status(400).json({ error: 'Table Name is required' });

        const envKey = (environmentId || 'qa').toLowerCase();
        const config = APP_CONFIG[envKey];
        if (!config) throw new Error(`Environment config not found for: ${envKey}`);

        const centralMdmServer = config.mdmServer;
        
        const normalizeName = (name) => (name || '').replace(/[\[\]]/g, '').replace('.lthed.com', '').toLowerCase();
        
        const currentServerClean = normalizeName(serverId);
        const centralMdmClean = normalizeName(centralMdmServer);

        // =========================================================
        // 🟢 PREPARE CLEAN PARAMETERS FOR STORED PROCEDURES
        // =========================================================
        // 1. Source Linked Server: Keep brackets, remove .lthed.com
        const cleanSourceLinkedServer = `[${centralMdmServer.replace('.lthed.com', '')}]`; 
        
        // 2. Remove brackets from all other parameters
        const cleanSourceDB = (database || 'MDM_Data').replace(/[\[\]]/g, ''); 
        const cleanTargetDB = (targetDb || 'MDM_Data').replace(/[\[\]]/g, ''); 
        const cleanSchema = (schema || 'dbo').replace(/[\[\]]/g, '');
        const cleanTableName = tableName.replace(/[\[\]]/g, '');

        // =========================================================
        // CASE 1: TRIGGERED FROM CENTRAL MDM (Omni-Sync)
        // =========================================================
        if (currentServerClean === centralMdmClean) {
            console.log(`🌐 Omni-Sync Triggered for [${cleanTableName}].`);
            
            let successLogs = [];
            let errorLogs =[];

            // STEP A: Sync the Central MDM Server FIRST
            console.log(`   🔄 STEP A: Syncing Central MDM (${centralMdmServer})...`);
            try {
                const mdmPool = await connectToSpecificServer(centralMdmServer);
                const mdmRequest = mdmPool.request();
                mdmRequest.requestTimeout = 0;
                
                await mdmRequest
                    .input('TableName', sql.NVarChar, tableName)
                    .input('SourceDBName', sql.NVarChar, database) // For central MDM, source is the app DB
                    .input('SchemaName', sql.NVarChar, schema)      
                    .execute('[MDM].[dbo].[usp_SyncSpecificTable]'); 
                    console.log(centralMdmServer,tableName,database,schema);

                successLogs.push(`Central MDM (${centralMdmServer})`);
            } catch (e) {
                console.error(`   ❌ Central MDM Sync Failed:`, e.message);
                return res.status(500).json({ error: 'Central MDM Sync failed. Aborting sub-server replication.', details: e.message });
            }

            // STEP B: Replicate to all Sub-Servers
            console.log(`   🔄 STEP B: Replicating to Sub-Servers...`);
            const configPool = await connectToSpecificServer(centralMdmServer);
            const serverListResult = await configPool.request()
                .input('env', sql.VarChar, envKey)
                .query(`SELECT DISTINCT server_name FROM [MDM].[dbo].[server_details] WHERE environment = @env`);

            const subServers = serverListResult.recordset
                .map(r => r.server_name)
                .filter(s => normalizeName(s) !== centralMdmClean);

            for (const srv of subServers) {
                try {
                    console.log(`      -> Replicating to: ${srv}`);
                    const pool = await connectToSpecificServer(srv);
                    const request = pool.request();
                    request.requestTimeout = 0; 

                    console.log(`      🛠️ DEBUG PARAMS FOR ${srv}:`, {
                        SourceLinkedServer: cleanSourceLinkedServer,
                        SourceDB: 'MDM_Data',
                        TargetDB: cleanTargetDB,
                        CurrentSchema: cleanSchema,
                        CurrentName: cleanTableName
                    });

                    await request
                        .input('SourceLinkedServer', sql.NVarChar, cleanSourceLinkedServer)
                        .input('SourceDB', sql.NVarChar, 'MDM_Data')
                        .input('TargetDB', sql.NVarChar, cleanTargetDB) 
                        .input('CurrentSchema', sql.NVarChar, cleanSchema)
                        .input('CurrentName', sql.NVarChar, cleanTableName)
                        .execute('[MDM].[dbo].[usp_ReplicateSingleTable_Worker]'); 
                    
                    successLogs.push(srv);
                } catch (e) {
                    console.error(`      ❌ Failed on ${srv}:`, e.message);
                    errorLogs.push(`${srv}: ${e.message}`);
                }
            }

            return res.json({ 
                success: true, 
                message: `Table '${cleanTableName}' synced to Central MDM and replicated to ${successLogs.length - 1} sub-servers.`,
                errors: errorLogs.length > 0 ? errorLogs : undefined
            });
        } 
        // =========================================================
        // CASE 2: TRIGGERED FROM SUB-SERVER (Single Replication)
        // =========================================================
        else {
            console.log(`🔄 Replicating table: ${cleanTableName} solely on Sub-Server ${serverId}...`);
            
            const pool = await connectToSpecificServer(serverId);
            const request = pool.request();
            request.requestTimeout = 0; 

            console.log(`      🛠️ DEBUG PARAMS FOR ${serverId}:`, {
                SourceLinkedServer: cleanSourceLinkedServer,
                SourceDB: cleanSourceDB,
                TargetDB: cleanTargetDB,
                CurrentSchema: cleanSchema,
                CurrentName: cleanTableName
            });

            await request
                .input('SourceLinkedServer', sql.NVarChar, cleanSourceLinkedServer)
                .input('SourceDB', sql.NVarChar, cleanSourceDB)
                .input('TargetDB', sql.NVarChar, cleanTargetDB) 
                .input('CurrentSchema', sql.NVarChar, cleanSchema)
                .input('CurrentName', sql.NVarChar, cleanTableName)
                .execute('[MDM].[dbo].[usp_ReplicateSingleTable_Worker]'); 

            return res.json({ success: true, message: `Table ${cleanTableName} replicated successfully on ${serverId}.` });
        }

    } catch (err) {
        console.error('❌ Sync Failed:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ---------------------------------------------------------
// SYNC ALL TABLES (VBS for Hub / VBS for Sub-Servers)
// ---------------------------------------------------------
router.post('/api/mdm/sync-all', async (req, res) => {
    try {
        const { serverId, environmentId } = req.body;

        // 1. Safety Check to prevent 'toLowerCase' crash
        if (!environmentId || !serverId) {
            return res.status(400).json({ error: "Missing required parameters: serverId or environmentId" });
        }

        const envKey = environmentId.toLowerCase();
        const config = APP_CONFIG[envKey];
        
        if (!config) {
            return res.status(404).json({ error: "Environment configuration not found" });
        }

        // Host comparison logic to detect Hub vs Sub-Server
        const centralMdmServer = config.mdmServer; 
        const currentServerClean = serverId.replace(/[\[\]]/g, '').toLowerCase();
        const centralMdmClean = centralMdmServer.replace(/[\[\]]/g, '').toLowerCase();

        console.log(`🚀 Master Sync All triggered for: ${serverId}`);

        // =========================================================
        // CASE 1: CENTRAL HUB SERVER
        // Action: Run the Hub Parallel VBScript
        // =========================================================
        if (currentServerClean === centralMdmClean) {
            console.log("📂 Target is HUB. Launching MasterParallelSync.vbs...");
            
            const vbsPath = './Sync/MasterParallelSync.vbs';
            const command = `cscript //nologo "${vbsPath}"`;

            exec(command, (error, stdout, stderr) => {
                if (error) console.error(`❌ Hub VBS Error: ${error.message}`);
                console.log(`✅ Hub VBS Output: ${stdout}`);
            });

            return res.json({ 
                success: true, 
                message: "Hub Parallel Sync started (VBS) in the background." 
            });
        } 

        // =========================================================
        // CASE 2: SUB-SERVER (Dev/QA)
        // Action: Run the Sub-Server syncmissing VBScript
        // =========================================================
        else {
            console.log("📂 Target is SUB-SERVER. Launching syncmissing.vbs...");
            
            // This is the VBS you use on Sub-Servers to pull from the Hub
            const vbsPath = 'D:\MDMREPO\MDM\Sync\syncmissing.vbs'; 
            const command = `cscript //nologo "${vbsPath}"`;

            exec(command, (error, stdout, stderr) => {
                if (error) console.error(`❌ Sub-Server VBS Error: ${error.message}`);
                console.log(`✅ Sub-Server VBS Output: ${stdout}`);
            });

            return res.json({ 
                success: true, 
                message: "Sub-Server Sync (VBS) started in the background." 
            });
        }

    } catch (err) {
        console.error('❌ Sync-All Route Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

router.post('/api/mdm/update-table-remarks', async (req, res) => {
    
    try {
        // 🟢 FIX 1: Destructure all needed fields, including environmentId
        const { serverId, primitiveId, database, schema, tableName, remarks, environmentId } = req.body;
        const envKey = (environmentId || 'qa').toLowerCase();
        const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];

        console.log(`[${environmentId}] Request for ${primitiveId} on ${serverId}`);
        const mdmHost = config.mdmServer; 
        // 🟢 FIX 2: Check 'serverId' (lowercase) to match the destructuring
        if (!tableName || !database || !mdmHost) {
            return res.status(400).json({ error: 'Identifiers (Table, DB, or Server) are missing.' });
        }

        console.log(`📝 Updating Remarks for ${tableName} on ${mdmHost}`);

        // 🟢 FIX 3: connectToSpecificServer needs the serverId string
        const pool = await connectToSpecificServer(mdmHost);

        const query = `
            UPDATE [MDM].[dbo].[tblTablesDetailsMDM]
            SET remarks = @remarks
            WHERE TableName = @tableName 
              AND SchemaName = @schema 
              AND DBName = @database
        `;

        await pool.request()
            .input('remarks', sql.NVarChar, remarks)
            .input('tableName', sql.VarChar, tableName)
            .input('schema', sql.VarChar, schema)
            .input('database', sql.VarChar, database)
            .query(query);

        res.json({ success: true, message: 'Remarks updated successfully.' });
    } catch (err) {
        console.error('Update Remarks Failed:', err.message);
        // This is where your "Server Name is required" error was being caught
        res.status(500).json({ error: err.message }); 
    }
});

// ---------------------------------------------------------
// ADD COLUMN FEATURE
// ---------------------------------------------------------

// 1. Get Tables for a specific Database
// router.get('/api/mdm/tables-list', async (req, res) => {
//     try {
//         const { serverId, database } = req.query;
//         if (!serverId || !database) return res.json([]);

//         const pool = await connectToSpecificServer(serverId);
//         const result = await pool.request().query(`
//             SELECT TOP 100 TABLE_SCHEMA as schemaName, TABLE_NAME as tableName 
//             FROM [${database}].INFORMATION_SCHEMA.TABLES 
//             WHERE TABLE_TYPE = 'BASE TABLE' 
//             ORDER BY TABLE_NAME
//         `);
//         res.json(result.recordset);
//     } catch (err) { 
//         res.status(500).json({ error: err.message }); 
//     }
// });
// 1. Get Tables for a specific Database (Optimized with Search & Limit)
// router.get('/api/mdm/tables-list', async (req, res) => {
//     try {
//         const { serverId, database, search } = req.query;
//         if (!serverId || !database) return res.json([]);

//         const pool = await connectToSpecificServer(serverId);
//         const request = pool.request();
        
//         // 🟢 FIX: Always limit to TOP 100 to prevent browser crashes
//         let query = `
//             SELECT TOP 100 TABLE_SCHEMA as schemaName, TABLE_NAME as tableName 
//             FROM [${database}].INFORMATION_SCHEMA.TABLES 
//             WHERE TABLE_TYPE = 'BASE TABLE' 
//         `;

//         // 🟢 FIX: Add search filter if user is typing
//         if (search) {
//             query += ` AND TABLE_NAME LIKE @searchTerm `;
//             request.input('searchTerm', sql.VarChar, `%${search}%`);
//         }

//         query += ` ORDER BY TABLE_NAME`;

//         const result = await request.query(query);
//         res.json(result.recordset);

//     } catch (err) { 
//         console.error('Table List Error:', err.message);
//         res.status(500).json({ error: err.message }); 
//     }
// });

// ---------------------------------------------------------
// GET TABLES LIST (With Server-Side Pagination & Search)
// ---------------------------------------------------------
router.get('/api/mdm/tables-list', async (req, res) => {
    try {
        // 🟢 Added 'page' and 'limit' parameters
        const { serverId, database, search, page = 1, limit = 100 } = req.query;
        if (!serverId || !database) return res.json({ data: [], totalPages: 0 });

        const pool = await connectToSpecificServer(serverId);
        const request = pool.request();
        
        // Calculate pagination offset
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // Base query
        let baseQuery = ` FROM [${database}].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' `;

        // Apply search filter if user is typing
        if (search) {
            baseQuery += ` AND TABLE_NAME LIKE @searchTerm `;
            request.input('searchTerm', sql.VarChar, `%${search}%`);
        }

        // 1. Get Total Count (To calculate total pages)
        const countResult = await request.query(`SELECT COUNT(*) as total ${baseQuery}`);
        const totalRecords = countResult.recordset[0].total;
        const totalPages = Math.ceil(totalRecords / parseInt(limit));

        // 2. Get Paginated Data
        const dataQuery = `
            SELECT TABLE_SCHEMA as schemaName, TABLE_NAME as tableName 
            ${baseQuery}
            ORDER BY TABLE_NAME
            OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY
        `;

        const dataResult = await request.query(dataQuery);

        // Return Data + Pagination Info
        res.json({
            data: dataResult.recordset,
            currentPage: parseInt(page),
            totalPages: totalPages,
            totalRecords: totalRecords
        });

    } catch (err) { 
        console.error('Table List Error:', err.message);
        res.status(500).json({ error: err.message }); 
    }
});

// ---------------------------------------------------------
// GET TOP 5 RECORDS (For View Button)
// ---------------------------------------------------------
// ---------------------------------------------------------
// GET TABLE DATA (Dynamic based on Role)
// ---------------------------------------------------------
router.get('/api/mdm/table-data', async (req, res) => {
    try {
        const { serverId, database, schema, tableName, role } = req.query;
        
        if (!serverId || !database || !tableName) {
            return res.status(400).json({ error: "Missing required parameters" });
        }

        const pool = await connectToSpecificServer(serverId);
        
        const cleanDB = database.replace(/[\[\]]/g, '');
        const cleanSchema = (schema || 'dbo').replace(/[\[\]]/g, '');
        const cleanTable = tableName.replace(/[\[\]]/g, '');

        // 🟢 LOGIC: If ADMIN, get all. If USER, get TOP 5.
        const topClause = (role === 'ADMIN') ? '' : 'TOP 5';

        // Query 1: Get the actual data
        const dataQuery = `SELECT ${topClause} * FROM[MDM_Data].[${cleanSchema}].[${cleanTable}]`;
        
        // Query 2: Get the total count of records
        const countQuery = `SELECT COUNT(*) as totalCount FROM [MDM_Data].[${cleanSchema}].[${cleanTable}]`;
        
        console.log(`📊 Fetching Data (${role}): [MDM_Data].[${cleanSchema}].[${cleanTable}]`);

        const dataResult = await pool.request().query(dataQuery);
        const countResult = await pool.request().query(countQuery);

        // Return both the rows and the total count
        res.json({
            data: dataResult.recordset,
            totalCount: countResult.recordset[0].totalCount
        });

    } catch (err) {
        console.error('❌ Fetch Table Data Failed:', err.message);
        res.status(500).json({ error: err.message });
    }
});
// 2. Add Column to Table
// 2. Add Column to Table (WITH COMPOSITE PK SUPPORT)
// router.post('/api/mdm/add-column', async (req, res) => {
//     try {
//         const { serverId, database, schema, tableName, columnName, dataType, length, isNullable, isPk, defaultValue } = req.body;
        
//         const pool = await connectToSpecificServer(serverId);
//         const request = pool.request();

//         let existingPkName = null;
//         let existingPkColumns =[];

//         // 1. If Admin wants this to be a PK, check if one already exists
//         if (isPk) {
//             const pkCheckQuery = `
//                 USE [${database}];
//                 SELECT kc.name AS PKName, c.name AS ColName
//                 FROM sys.key_constraints kc
//                 JOIN sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id
//                 JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
//                 WHERE kc.parent_object_id = OBJECT_ID('${schema}.${tableName}') AND kc.type = 'PK'
//             `;
//             const pkCheck = await request.query(pkCheckQuery);

//             if (pkCheck.recordset.length > 0) {
//                 existingPkName = pkCheck.recordset[0].PKName;
//                 existingPkColumns = pkCheck.recordset.map(row => `[${row.ColName}]`);
//             }
//         }

//         // 2. Build the Column Definition
//         let colDef = `[${columnName}] ${dataType}`;
        
//         if (length && !['INT', 'DATE', 'BIT', 'DATETIME'].includes(dataType.toUpperCase())) {
//             colDef += `(${length})`;
//         }

//         // Primary Keys MUST be NOT NULL
//         if (isPk) {
//             colDef += ' NOT NULL';
//         } else {
//             colDef += isNullable ? ' NULL' : ' NOT NULL';
//         }

//         if (defaultValue) {
//             colDef += ` DEFAULT ${defaultValue}`;
//         }

//         // 3. Start building the execution script
//         let finalQuery = `USE [${database}];\n`;

//         // If a PK already exists and we want to add this to it (Composite PK)
//         if (isPk && existingPkName) {
//             console.log(`⚠️ Converting to Composite PK for ${tableName}`);
            
//             // Step A: Drop the old PK
//             finalQuery += `ALTER TABLE[${schema}].[${tableName}] DROP CONSTRAINT [${existingPkName}];\n`;
            
//             // Step B: Add the new column
//             finalQuery += `ALTER TABLE [${schema}].[${tableName}] ADD ${colDef};\n`;
            
//             // Step C: Recreate the PK with old columns + new column
//             existingPkColumns.push(`[${columnName}]`); // Add new column to the list
//             const compositeCols = existingPkColumns.join(', ');
            
//             finalQuery += `ALTER TABLE [${schema}].[${tableName}] ADD CONSTRAINT[${existingPkName}] PRIMARY KEY (${compositeCols});\n`;
//         } 
//         // If no PK exists, or we are just adding a normal column
//         else {
//             if (isPk) colDef += ' PRIMARY KEY';
//             finalQuery += `ALTER TABLE [${schema}].[${tableName}] ADD ${colDef};\n`;
//         }

//         console.log(`🛠️ Executing SQL:\n${finalQuery}`);
        
//         // 4. Execute the final script
//         await request.query(finalQuery);

//         res.json({ success: true, message: `Column '${columnName}' added successfully.` });

//     } catch (err) {
//         console.error('❌ Add Column Failed:', err.message);
        
//         // Check if it failed because of Foreign Keys
//         if (err.message.includes('conflicts with the FOREIGN KEY constraint')) {
//             res.status(500).json({ error: 'Cannot modify Primary Key because other tables rely on it (Foreign Key conflict).' });
//         } else {
//             res.status(500).json({ error: err.message });
//         }
//     }
// });

router.post('/api/mdm/add-column', async (req, res) => {
    try {
        // 🟢 Added environmentId to the destructuring
        const { environmentId, serverId, database, schema, tableName, columnName, dataType, length, isNullable, isPk, defaultValue } = req.body;
        
        // 1. Determine the environment and get the Central MDM Server
        const envKey = (environmentId || 'qa').toLowerCase();
        const config = APP_CONFIG[envKey];
        if (!config) throw new Error(`Environment config not found for: ${envKey}`);
        
        const mdmHost = config.mdmServer;
        const mdmPool = await connectToSpecificServer(mdmHost);

        // 2. Fetch ALL servers for this environment from your server_details table
        const serverListResult = await mdmPool.request()
            .input('env', sql.VarChar, envKey)
            .query(`SELECT DISTINCT server_name FROM [MDM].[dbo].[server_details] WHERE environment = @env`);
        
        // Create a unique list of servers (Sub-servers + Central MDM Server)
        let serversToUpdate = new Set(serverListResult.recordset.map(r => r.server_name));
        serversToUpdate.add(mdmHost); // Ensure Central MDM is included
        
        // If a specific serverId was passed, ensure it's in the list too
        if (serverId) serversToUpdate.add(serverId);

        let successLogs =[];
        let errorLogs =[];

        console.log(`🚀 Deploying Column '${columnName}' to ${serversToUpdate.size} servers in ${envKey.toUpperCase()}...`);

        // 3. LOOP THROUGH EVERY SERVER AND APPLY YOUR EXACT LOGIC
        for (const currentServer of serversToUpdate) {
            try {
                console.log(`   🔄 Processing on Server: ${currentServer}`);
                
                const pool = await connectToSpecificServer(currentServer);
                const request = pool.request();

                let existingPkName = null;
                let existingPkColumns =[];

                // A. If Admin wants this to be a PK, check if one already exists ON THIS SPECIFIC SERVER
                if (isPk) {
                    const pkCheckQuery = `
                        USE[${database}];
                        SELECT kc.name AS PKName, c.name AS ColName
                        FROM sys.key_constraints kc
                        JOIN sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id
                        JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
                        WHERE kc.parent_object_id = OBJECT_ID('${schema}.${tableName}') AND kc.type = 'PK'
                    `;
                    const pkCheck = await request.query(pkCheckQuery);

                    if (pkCheck.recordset.length > 0) {
                        existingPkName = pkCheck.recordset[0].PKName;
                        existingPkColumns = pkCheck.recordset.map(row => `[${row.ColName}]`);
                    }
                }

                // B. Build the Column Definition
                let colDef = `[${columnName}] ${dataType}`;
                
                if (length && !['INT', 'DATE', 'BIT', 'DATETIME'].includes(dataType.toUpperCase())) {
                    colDef += `(${length})`;
                }

                // Primary Keys MUST be NOT NULL
                if (isPk) {
                    colDef += ' NOT NULL';
                } else {
                    colDef += isNullable ? ' NULL' : ' NOT NULL';
                }

                if (defaultValue) {
                    colDef += ` DEFAULT ${defaultValue}`;
                }

                // C. Start building the execution script
                let finalQuery = `USE [${database}];\n`;

                // If a PK already exists and we want to add this to it (Composite PK)
                if (isPk && existingPkName) {
                    console.log(`      ⚠️ Converting to Composite PK for ${tableName} on ${currentServer}`);
                    
                    // Step A: Drop the old PK
                    finalQuery += `ALTER TABLE [${schema}].[${tableName}] DROP CONSTRAINT[${existingPkName}];\n`;
                    
                    // Step B: Add the new column
                    finalQuery += `ALTER TABLE [${schema}].[${tableName}] ADD ${colDef};\n`;
                    
                    // Step C: Recreate the PK with old columns + new column
                    existingPkColumns.push(`[${columnName}]`); // Add new column to the list
                    const compositeCols = existingPkColumns.join(', ');
                    
                    finalQuery += `ALTER TABLE [${schema}].[${tableName}] ADD CONSTRAINT [${existingPkName}] PRIMARY KEY (${compositeCols});\n`;
                } 
                // If no PK exists, or we are just adding a normal column
                else {
                    if (isPk) colDef += ' PRIMARY KEY';
                    finalQuery += `ALTER TABLE[${schema}].[${tableName}] ADD ${colDef};\n`;
                }

                // D. Execute the final script on THIS server
                await request.query(finalQuery);
                successLogs.push(currentServer);
                console.log(`      ✅ Success on ${currentServer}`);

            } catch (serverErr) {
                console.error(`      ❌ Failed on ${currentServer}:`, serverErr.message);
                
                // Check if it failed because of Foreign Keys
                if (serverErr.message.includes('conflicts with the FOREIGN KEY constraint')) {
                    errorLogs.push(`${currentServer}: Cannot modify PK due to Foreign Key conflict.`);
                } else {
                    errorLogs.push(`${currentServer}: ${serverErr.message}`);
                }
            }
        }

        // 4. Final Response
        if (successLogs.length === 0) {
            return res.status(500).json({ error: 'Failed to add column on all servers.', details: errorLogs });
        }

        res.json({ 
            success: true, 
            message: `Column '${columnName}' added successfully to ${successLogs.length} servers.`,
            errors: errorLogs.length > 0 ? errorLogs : undefined
        });

    } catch (err) {
        console.error('❌ Add Column Route Failed:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ============================================================================
// --- ENTERPRISE HELPERS (Ensure these are at the top of your file) ---
// ============================================================================
const chunkArray = (array, size) => {
    const chunked =[];
    for (let i = 0; i < array.length; i += size) {
        chunked.push(array.slice(i, i + size));
    }
    return chunked;
};

const normalizeSql = (sqlStr) => {
    if (!sqlStr) return '';
    return sqlStr
        .replace(/\r\n|\n|\r/g, ' ') 
        .replace(/\s+/g, ' ')        
        .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
        .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
        .trim().toLowerCase();       
};

const normalizeDefault = (def) => {
    if (!def) return '';
    let result = def.trim();
    while (result.startsWith('(') && result.endsWith(')')) {
        result = result.slice(1, -1).trim();
    }
    return result.toLowerCase();
};
router.post('/api/mdm/port-structure', async (req, res) => {
    
    const { sourceServer, targetServer, databaseName, tableName, schema } = req.body; 
    const db = databaseName || 'MDM_Data';                           

    try {
        if (!sourceServer || !targetServer) {
            return res.status(400).json({ error: "Source and Target servers are required." });
        }

        console.log(`🚀 Starting PARALLEL Porting: ${sourceServer} -> ${targetServer}`);
        if (tableName) console.log(`   > Single Table Mode:[${schema || 'dbo'}].[${tableName}]`);

        const sourcePool = await connectToSpecificServer(sourceServer);
        const targetPool = await connectToSpecificServer(targetServer);

        // ====================================================================
        // PHASE 1: TABLE STRUCTURES & INDEXES
        // ====================================================================
        let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM [${db}].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
        if (tableName) {
            const cleanTbl = tableName.replace(/[\[\]]/g, '');
            const cleanSch = schema ? schema.replace(/[\[\]]/g, '') : 'dbo';
            tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
        }

        const tablesResult = await sourcePool.request().query(tablesQuery);
        const tables = tablesResult.recordset;

        if (tables.length === 0) return res.json({ success: true, message: `No tables found.`, details:[] });

        console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

        let totalTablesUpdated = 0;
        let totalCodeObjectsUpdated = 0;
        let changeLog =[];

        const tableBatches = chunkArray(tables, 10);

        for (const batch of tableBatches) {
            await Promise.all(batch.map(async (table) => {
                const sch = table.TABLE_SCHEMA;
                const tblName = table.TABLE_NAME;
                const fullTableTarget = `[${db}].[${sch}].[${tblName}]`;

                await targetPool.request().query(`
                    BEGIN TRY
                        IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${sch}')
                        EXEC [${db}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
                    END TRY BEGIN CATCH END CATCH
                `);

                const colQuery = `
                    SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
                           COLUMNPROPERTY(OBJECT_ID('[${db}].[${sch}].[${tblName}]'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
                           dc.name AS DefaultName, dc.definition AS DefaultDef,
                           cc.is_computed AS IsComputed, cc.definition AS ComputedDef
                    FROM [${db}].INFORMATION_SCHEMA.COLUMNS c
                    LEFT JOIN [${db}].sys.columns sc ON sc.object_id = OBJECT_ID('[${db}].[${sch}].[${tblName}]') AND sc.name = c.COLUMN_NAME
                    LEFT JOIN [${db}].sys.default_constraints dc ON sc.default_object_id = dc.object_id
                    LEFT JOIN [${db}].sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
                    WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
                    ORDER BY c.ORDINAL_POSITION`;

                const pkNameQuery = `SELECT kc.name AS PK_Name FROM [${db}].sys.key_constraints kc JOIN [${db}].sys.tables t ON kc.parent_object_id = t.object_id JOIN [${db}].sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
                const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM [${db}].sys.key_constraints kc JOIN[${db}].sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN [${db}].sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN [${db}].sys.tables t ON kc.parent_object_id = t.object_id JOIN [${db}].sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
                const fkQuery = `
                    SELECT fk.name AS FkName,
                        'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT[' + fk.name + '];' AS DropScript,
                        'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM [${db}].sys.foreign_key_columns fkc JOIN [${db}].sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM [${db}].sys.foreign_key_columns fkc JOIN [${db}].sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
                    FROM [${db}].sys.foreign_keys fk JOIN [${db}].sys.tables ct ON fk.parent_object_id = ct.object_id JOIN [${db}].sys.schemas cs ON ct.schema_id = cs.schema_id
                    WHERE fk.referenced_object_id = OBJECT_ID('[${db}].[${sch}].[${tblName}]')`;

                const idxQuery = `
                    SELECT i.name AS IdxName, i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
                           STUFF((SELECT ',' + QUOTENAME(c.name) + CASE WHEN ic.is_descending_key = 1 THEN ' DESC' ELSE ' ASC' END FROM [${db}].sys.index_columns ic JOIN[${db}].sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0 ORDER BY ic.key_ordinal FOR XML PATH('')), 1, 1, '') AS Keys,
                           STUFF((SELECT ',' + QUOTENAME(c.name) FROM [${db}].sys.index_columns ic JOIN [${db}].sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1 ORDER BY ic.index_column_id FOR XML PATH('')), 1, 1, '') AS Includes
                    FROM [${db}].sys.indexes i WHERE i.object_id = OBJECT_ID('[${db}].[${sch}].[${tblName}]') AND i.is_primary_key = 0 AND i.type > 0`;

                const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes, srcIdxRes, tgtIdxRes] = await Promise.all([
                    sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
                    targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
                    targetPool.request().query(fkQuery), sourcePool.request().query(idxQuery), targetPool.request().query(idxQuery)
                ]);

                const srcCols = srcColsRes.recordset; const tgtCols = tgtColsRes.recordset;
                const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
                const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
                const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
                const dependentFks = tgtFkRes.recordset;

                //if (tgtCols.length === 0) return; // AutoCreate handles new tables
                // ==========================================
                // CASE A: TABLE DOES NOT EXIST IN TARGET (CREATE IT)
                // ==========================================
                if (tgtCols.length === 0) {
                    console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
                    let colDefs = srcCols.map(s => {
                        let typeDef = s.DATA_TYPE;
                        if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
                            if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
                                let len = s.CHARACTER_MAXIMUM_LENGTH;
                                typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
                            } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
                                typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
                            }
                        }

                        // Handle Collation, Identity, Nullability, and Defaults
                        const colla = (s.COLLATION_NAME && ['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
                        const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
                        const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
                        const nullb = isPkCol ? ' NOT NULL' : (s.IS_NULLABLE === 'YES' ? ' NULL' : ' NOT NULL');
                        const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

                        if (s.IsComputed) {
                            return `[${s.COLUMN_NAME}] AS ${s.ComputedDef}`;
                        } else {
                            return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
                        }
                    });

                    // Build Primary Key Constraint
                    let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT [PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
                    
                    // Final Create Table SQL
                    let createSql = `CREATE TABLE ${fullTableTarget} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

                    try {
                        const reqTarget = targetPool.request();
                        reqTarget.requestTimeout = 0;
                        await reqTarget.query(createSql);
                        totalTablesUpdated++;
                        changeLog.push(`CREATED: ${sch}.${tblName}`);
                        console.log(`      ✅ Created: ${sch}.${tblName}`);
                    } catch (err) {
                        console.error(`      ❌ Create Error on ${tblName}: ${err.message}`);
                        changeLog.push(`ERROR Creating ${tblName}: ${err.message}`);
                    }
                    
                    return; // 🟢 CRITICAL: Exit this table's loop so we don't try to run 'ALTER' logic below
                }
                let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
                let scripts = { preDrops:[], colDrops: [], alters: [], postAdds:[] };
                let processedCols = new Set();

                srcCols.forEach(s => {
                    if (processedCols.has(s.COLUMN_NAME)) return;
                    processedCols.add(s.COLUMN_NAME);

                    const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
                    const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
                    const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
                    let typeDef = s.DATA_TYPE;
                    if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
                        if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
                            let len = s.CHARACTER_MAXIMUM_LENGTH;
                            typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
                        } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
                            typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
                        }
                    }

                    if (!t) {
                        if (s.IsComputed) {
                            scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
                        } else {
                            const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
                            let deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

                            if (nullability === 'NOT NULL' && !deflt && !s.IsIdentity && !s.IsComputed) {
                                if (['varchar', 'nvarchar', 'char', 'nchar', 'text', 'ntext'].includes(s.DATA_TYPE)) deflt = ` DEFAULT ''`;
                            }
                            scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] ${typeDef} ${ident} ${nullability}${deflt}`);
                            
                            // 🟢 FIX: If we add a column that is part of the PK, we MUST rebuild the PK
                            if (isPkCol) requiresPkRebuild = true;
                        }
                    } 
                    else {
                        if (s.IsIdentity !== t.IsIdentity) {
                            changeLog.push(`⚠️ WARNING: Identity mismatch on ${sch}.${tblName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
                        }

                        if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
                            if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
                            if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTableTarget} ADD CONSTRAINT[DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
                        }

                        if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
                            const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
                            const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
                            const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

                            if (isSourceLarger || isTypeDiff || needsNotNullFix) {
                                
                                // 🟢 FIX 1: If we are forcing a column to NOT NULL, we must clear out existing NULLs first!
                                if (needsNotNullFix) {
                                    let safeDefault = "''"; // Default for strings
                                    if (['int', 'bigint', 'decimal', 'numeric', 'float', 'bit'].includes(s.DATA_TYPE)) safeDefault = '0';
                                    if (['datetime', 'date', 'datetime2'].includes(s.DATA_TYPE)) safeDefault = 'GETDATE()';
                                    
                                    // Push an UPDATE statement to run BEFORE the ALTER COLUMN
                                    scripts.preDrops.push(`UPDATE ${fullTableTarget} SET [${s.COLUMN_NAME}] = ${safeDefault} WHERE [${s.COLUMN_NAME}] IS NULL`);
                                }

                                scripts.alters.push(`ALTER TABLE ${fullTableTarget} ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef} ${nullability}`);
                                
                                // 🟢 FIX 2: If we alter the data type of a column that is in the PK, we MUST drop the PK first!
                                if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
                            }
                        }
                    }
                });

                tgtCols.forEach(t => {
                    const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
                    if (!s) {
                        if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
                        scripts.colDrops.push(`ALTER TABLE ${fullTableTarget} DROP COLUMN [${t.COLUMN_NAME}]`);
                        if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
                    }
                });

                srcIdxRes.recordset.forEach(sIdx => {
                    const tIdx = tgtIdxRes.recordset.find(i => i.IdxName === sIdx.IdxName);
                    const idxDefMatch = tIdx && (sIdx.Keys === tIdx.Keys) && (sIdx.Includes === tIdx.Includes) && (sIdx.is_unique === tIdx.is_unique) && (normalizeDefault(sIdx.filter_definition) === normalizeDefault(tIdx.filter_definition));

                    if (!tIdx || !idxDefMatch) {
                        if (tIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTableTarget}`);
                        let idxSql = `CREATE ${sIdx.is_unique ? 'UNIQUE ' : ''}${sIdx.type_desc === 'CLUSTERED' ? 'CLUSTERED ' : 'NONCLUSTERED '}INDEX [${sIdx.IdxName}] ON ${fullTableTarget} (${sIdx.Keys})`;
                        if (sIdx.Includes) idxSql += ` INCLUDE (${sIdx.Includes})`;
                        if (sIdx.has_filter) idxSql += ` WHERE ${sIdx.filter_definition}`;
                        scripts.postAdds.push(idxSql);
                    }
                });

                tgtIdxRes.recordset.forEach(tIdx => {
                    const sIdx = srcIdxRes.recordset.find(i => i.IdxName === tIdx.IdxName);
                    if (!sIdx) scripts.preDrops.push(`DROP INDEX[${tIdx.IdxName}] ON ${fullTableTarget}`);
                });

                // 5. ASSEMBLE TRANSACTION BLOCK
                let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
                if (hasChanges) {
                    let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE[${db}];\n`;

                    // 🟢 FIX 3: Drop PK and dependent Foreign Keys BEFORE altering columns
                    if (requiresPkRebuild && tgtPkName) {
                        dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
                        transactionScript += `  ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${tgtPkName}];\n`; 
                    }
                    
                    scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
                    scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
                    scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
                    scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

                    // 🟢 FIX 4: Recreate PK and Foreign Keys AFTER altering columns
                    if (requiresPkRebuild && srcPkCols.length > 0) {
                        const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
                        transactionScript += `  ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
                        dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
                    }

                    transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

                    try {
                        const request = targetPool.request();
                        request.requestTimeout = 0; 
                        await request.batch(transactionScript);
                        totalTablesUpdated++;
                        changeLog.push(`ALTERED: ${sch}.${tblName} (Changes: ${scripts.alters.length}, PK Rebuilt: ${requiresPkRebuild})`);
                    } catch (err) {
                        if (!err.message.includes("must be unique")) {
                            console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
                        }
                    }
                }
            }));
        }

        // ====================================================================
        // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
        // ====================================================================
        if (!tableName) {
            console.log(`📋 Phase 2: Analyzing Code Objects...`);
            const getCodeQuery = (dbName) => `
                SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
                FROM [${dbName}].sys.sql_modules m
                JOIN[${dbName}].sys.objects o ON m.object_id = o.object_id
                JOIN[${dbName}].sys.schemas s ON o.schema_id = s.schema_id
                WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
                ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

            const [srcCodeRes, tgtCodeRes] = await Promise.all([
                sourcePool.request().query(getCodeQuery(db)),
                targetPool.request().query(getCodeQuery(db))
            ]);

            let failedCodeObjects = [];
            let pendingCodeObjects =[];

            for (const srcObj of srcCodeRes.recordset) {
                const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
                if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
                    pendingCodeObjects.push(srcObj);
                }
            }

            for (const obj of pendingCodeObjects) {
                let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
                try {
                    const request = targetPool.request();
                    request.requestTimeout = 0; 
                    
                    // 🟢 FIX 5: Corrected Phase 2 Execution (Removed the copy-paste bug)
                    const escapedScript = script.replace(/'/g, "''"); 
                    const wrapperSql = `EXEC [${db}].sys.sp_executesql N'${escapedScript}'`;
                    
                    let retries = 3;
                    while (retries > 0) {
                        try {
                            await request.query(wrapperSql);
                            totalCodeObjectsUpdated++;
                            changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
                            break; 
                        } catch (err) {
                            if (err.message.toLowerCase().includes('deadlock') && retries > 1) {
                                retries--;
                                await new Promise(r => setTimeout(r, Math.floor(Math.random() * 500) + 100)); 
                            } else {
                                failedCodeObjects.push(obj); 
                                break; 
                            }
                        }
                    }
                } catch (err) {
                    failedCodeObjects.push(obj); 
                }
            }

            // Retry Pass for Dependencies
            if (failedCodeObjects.length > 0) {
                console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
                for (const obj of failedCodeObjects) {
                    let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
                    try {
                        const req = targetPool.request();
                        req.requestTimeout = 0;
                        const escapedScript = script.replace(/'/g, "''"); 
                        const wrapperSql = `EXEC [${db}].sys.sp_executesql N'${escapedScript}'`;
                        
                        await req.query(wrapperSql);
                        totalCodeObjectsUpdated++;
                        changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated (Retry).`);
                    } catch (err) {
                        console.error(`❌ Code Object Error [${obj.ObjectName}]: ${err.message}`);
                        changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
                    }
                }
            }
        }

        console.log("\n✅ Node.js Porting Process Finished.");
        res.json({ 
            success: true, 
            message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
            details: changeLog
        });

    } catch (err) {
        console.error('❌ Port Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});
// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     const { sourceServer, targetServer, databaseName, tableName, schema } = req.body; 
//     const db = databaseName || 'MDM_Data';                           

//     try {
//         if (!sourceServer || !targetServer) {
//             return res.status(400).json({ error: "Source and Target servers are required." });
//         }

//         console.log(`🚀 Starting PARALLEL Porting: ${sourceServer} -> ${targetServer}`);
//         if (tableName) console.log(`   > Single Table Mode:[${schema || 'dbo'}].[${tableName}]`);

//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES & INDEXES
//         // ====================================================================
//         // 🟢 FIX: Added brackets[${db}] everywhere
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM[${db}].INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (tableName) {
//             const cleanTbl = tableName.replace(/[\[\]]/g, '');
//             const cleanSch = schema ? schema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) return res.json({ success: true, message: `No tables found.`, details:[] });

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTableTarget = `[${db}].[${sch}].[${tblName}]`;

//                 await targetPool.request().query(`
//                     BEGIN TRY
//                         IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${sch}')
//                         EXEC [${db}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
//                     END TRY BEGIN CATCH END CATCH
//                 `);

//                 // 🟢 FIX: Added brackets [${db}]
//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('[${db}].[${sch}].[${tblName}]'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM [${db}].INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN [${db}].sys.columns sc ON sc.object_id = OBJECT_ID('[${db}].[${sch}].[${tblName}]') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN [${db}].sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN [${db}].sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM [${db}].sys.key_constraints kc JOIN [${db}].sys.tables t ON kc.parent_object_id = t.object_id JOIN [${db}].sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM [${db}].sys.key_constraints kc JOIN[${db}].sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN [${db}].sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN [${db}].sys.tables t ON kc.parent_object_id = t.object_id JOIN [${db}].sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM [${db}].sys.foreign_key_columns fkc JOIN [${db}].sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM[${db}].sys.foreign_key_columns fkc JOIN [${db}].sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM [${db}].sys.foreign_keys fk JOIN [${db}].sys.tables ct ON fk.parent_object_id = ct.object_id JOIN [${db}].sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('[${db}].[${sch}].[${tblName}]')`;

//                 const idxQuery = `
//                     SELECT i.name AS IdxName, i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) + CASE WHEN ic.is_descending_key = 1 THEN ' DESC' ELSE ' ASC' END FROM [${db}].sys.index_columns ic JOIN [${db}].sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0 ORDER BY ic.key_ordinal FOR XML PATH('')), 1, 1, '') AS Keys,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) FROM[${db}].sys.index_columns ic JOIN [${db}].sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1 ORDER BY ic.index_column_id FOR XML PATH('')), 1, 1, '') AS Includes
//                     FROM [${db}].sys.indexes i WHERE i.object_id = OBJECT_ID('[${db}].[${sch}].[${tblName}]') AND i.is_primary_key = 0 AND i.type > 0`;

//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes, srcIdxRes, tgtIdxRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery), sourcePool.request().query(idxQuery), targetPool.request().query(idxQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 // ==========================================
//                 // CASE A: TABLE DOES NOT EXIST IN TARGET (CREATE IT)
//                 // ==========================================
//                 if (tgtCols.length === 0) {
//                     console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
//                     let colDefs = srcCols.map(s => {
//                         let typeDef = s.DATA_TYPE;
//                         if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                                 let len = s.CHARACTER_MAXIMUM_LENGTH;
//                                 typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                             } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                                 typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                             }
//                         }

//                         // Added Collation Handling
//                         const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
                        
//                         const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                         const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                         const nullb = isPkCol ? ' NOT NULL' : (s.IS_NULLABLE === 'YES' ? ' NULL' : ' NOT NULL');
//                         const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                         if (s.IsComputed) {
//                             return `[${s.COLUMN_NAME}] AS ${s.ComputedDef}`;
//                         } else {
//                             return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
//                         }
//                     });

//                     // Build Primary Key
//                     let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT[PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
                    
//                     // Final Create Table SQL
//                     let createSql = `CREATE TABLE ${fullTableTarget} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

//                     try {
//                         const reqTarget = targetPool.request();
//                         reqTarget.requestTimeout = 0;
//                         await reqTarget.query(createSql);
//                         totalTablesUpdated++;
//                         changeLog.push(`CREATED: ${sch}.${tblName}`);
//                         console.log(`      ✅ Created: ${sch}.${tblName}`);
//                     } catch (err) {
//                         console.error(`      ❌ Create Error on ${tblName}: ${err.message}`);
//                         changeLog.push(`ERROR Creating ${tblName}: ${err.message}`);
//                     }
                    
//                     return; // 🟢 Exit this table's loop so we don't try to run 'ALTER' logic below
//                 }

//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], colDrops: [], alters:[], postAdds:[] };
//                 let processedCols = new Set();

//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }

//                     if (!t) {
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             let deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                             if (nullability === 'NOT NULL' && !deflt && !s.IsIdentity && !s.IsComputed) {
//                                 if (['varchar', 'nvarchar', 'char', 'nchar', 'text', 'ntext'].includes(s.DATA_TYPE)) deflt = ` DEFAULT ''`;
//                             }
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] ${typeDef} ${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity mismatch on ${sch}.${tblName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTableTarget} ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 tgtCols.forEach(t => {
//                     const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
//                     if (!s) {
//                         if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
//                         scripts.colDrops.push(`ALTER TABLE ${fullTableTarget} DROP COLUMN [${t.COLUMN_NAME}]`);
//                         if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
//                     }
//                 });

//                 srcIdxRes.recordset.forEach(sIdx => {
//                     const tIdx = tgtIdxRes.recordset.find(i => i.IdxName === sIdx.IdxName);
//                     const idxDefMatch = tIdx && (sIdx.Keys === tIdx.Keys) && (sIdx.Includes === tIdx.Includes) && (sIdx.is_unique === tIdx.is_unique) && (normalizeDefault(sIdx.filter_definition) === normalizeDefault(tIdx.filter_definition));

//                     if (!tIdx || !idxDefMatch) {
//                         if (tIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTableTarget}`);
//                         let idxSql = `CREATE ${sIdx.is_unique ? 'UNIQUE ' : ''}${sIdx.type_desc === 'CLUSTERED' ? 'CLUSTERED ' : 'NONCLUSTERED '}INDEX[${sIdx.IdxName}] ON ${fullTableTarget} (${sIdx.Keys})`;
//                         if (sIdx.Includes) idxSql += ` INCLUDE (${sIdx.Includes})`;
//                         if (sIdx.has_filter) idxSql += ` WHERE ${sIdx.filter_definition}`;
//                         scripts.postAdds.push(idxSql);
//                     }
//                 });

//                 tgtIdxRes.recordset.forEach(tIdx => {
//                     const sIdx = srcIdxRes.recordset.find(i => i.IdxName === tIdx.IdxName);
//                     if (!sIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTableTarget}`);
//                 });

//                 // 5. ASSEMBLE TRANSACTION BLOCK
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     try {
//                         const request = targetPool.request();
//                         request.requestTimeout = 0; 
//                         await request.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`ALTERED: ${sch}.${tblName} (Changes: ${scripts.alters.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                     } catch (err) {
//                         if (!err.message.includes("must be unique")) console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         if (!tableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects...`);
//             const getCodeQuery = (dbName) => `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM [${dbName}].sys.sql_modules m
//                 JOIN [${dbName}].sys.objects o ON m.object_id = o.object_id
//                 JOIN [${dbName}].sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const [srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(getCodeQuery(db)),
//                 targetPool.request().query(getCodeQuery(db))
//             ]);

//             let failedCodeObjects = [];
//             let pendingCodeObjects = [];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     pendingCodeObjects.push(srcObj);
//                 }
//             }

//             for (const obj of pendingCodeObjects) {
//                 // 1. Prepare the script (CREATE OR ALTER)
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
                
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0; 
                    
//                     // 🟢 RESTORED: ANTI-DEADLOCK RETRY LOGIC
//                     let retries = 3;
//                     while (retries > 0) {
//                         try {
//                             await request.batch(transactionScript);
//                             totalTablesUpdated++;
//                             changeLog.push(`ALTERED: ${sch}.${tblName} (Changes: ${scripts.alters.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                             break; // Success! Break out of the retry loop
//                         } catch (err) {
//                             // If SQL Server says 'deadlock', wait a fraction of a second and try again
//                             if (err.message.toLowerCase().includes('deadlock') && retries > 1) {
//                                 retries--;
//                                 console.log(`   ⏳ Deadlock on ${tblName}. Retrying... (${retries} attempts left)`);
//                                 // Random wait between 100ms and 600ms to desync the colliding threads
//                                 await new Promise(r => setTimeout(r, Math.floor(Math.random() * 500) + 100)); 
//                             } else {
//                                 // If it's a real error (not a deadlock), log it and stop trying
//                                 if (!err.message.includes("must be unique")) {
//                                     console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                                 }
//                                 break; 
//                             }
//                         }
//                     }
//                 } catch (err) {
//                     failedCodeObjects.push(obj); 
//                 }
//             }

//             // Retry Pass for Dependencies (same logic)
//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         const escapedScript = script.replace(/'/g, "''"); 
//                         const wrapperSql = `EXEC [${db}].sys.sp_executesql N'${escapedScript}'`;
                        
//                         await req.query(wrapperSql);
//                         totalCodeObjectsUpdated++;
//                         console.log(`   ✅ Ported ${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} (Retry Success)`);
//                     } catch (err) {
//                         console.error(`   ❌ Permanent Failure on ${obj.ObjectType} [${obj.ObjectName}]: ${err.message}`);
//                         changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });





// Store active cron jobs in memory so we can start/stop them dynamically
const activeCronJobs = {};

// ---------------------------------------------------------
// BACKGROUND SCHEDULER ENGINE
// ---------------------------------------------------------
async function executeScheduledSync(jobId, environment) {
    console.log(`\n⏰ [CRON JOB ${jobId}] Triggered for Environment: ${environment}`);
    
    // 1. Log the Last Run time in the database
    try {
        const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22'); // Your Central MDM Server
        await pool.request()
            .input('jobId', sql.Int, jobId)
            .query(`UPDATE [MDM].[dbo].[MDM_ScheduledJobs] SET LastRun = GETDATE() WHERE JobID = @jobId`);
    } catch (e) { console.error('Cron DB Log Error:', e.message); }

    // 2. RUN SCRIPT 1: Master Parallel Sync
    console.log(`▶️ [CRON JOB ${jobId}] Step 1: Running MasterParallelSync.vbs...`);
    const masterPath = 'D:\\DW\\SingleScript\\MasterParallelSync.vbs';
    
    exec(`cscript //nologo //b "${masterPath}"`, (error, stdout, stderr) => {
        if (error) {
            console.error(`❌[CRON JOB ${jobId}] Master Sync Failed:`, error.message);
            return;
        }
        console.log(`✅ [CRON JOB ${jobId}] Master Sync Complete.`);
        console.log(`⏳ [CRON JOB ${jobId}] Waiting 10 minutes before running Missing Sync...`);

        // 3. WAIT 10 MINUTES (600,000 milliseconds)
        setTimeout(() => {
            console.log(`▶️ [CRON JOB ${jobId}] Step 2: Running syncmissing.vbs...`);
            const missingPath = 'D:\\DW\\SingleScript\\syncmissing.vbs';
            
            exec(`cscript //nologo //b "${missingPath}"`, (err2, out2, std2) => {
                if (err2) {
                    console.error(`❌ [CRON JOB ${jobId}] Missing Sync Failed:`, err2.message);
                    return;
                }
                console.log(`✅ [CRON JOB ${jobId}] Missing Sync Complete! Sequence finished.`);
            });
            
        }, 10 * 60 * 1000); // 10 minutes * 60 seconds * 1000 ms
    });
}

// Function to load and start jobs from the database when Node boots up
async function loadAndStartCronJobs() {
    try {
        const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
        const result = await pool.request().query(`SELECT * FROM [MDM].[dbo].[MDM_ScheduledJobs] WHERE IsActive = 1`);
        
        result.recordset.forEach(job => {
            if (cron.validate(job.CronExpression)) {
                // Schedule the job
                activeCronJobs[job.JobID] = cron.schedule(job.CronExpression, () => {
                    executeScheduledSync(job.JobID, job.Environment);
                });
                console.log(`🕒 Job Loaded: [${job.JobName}] running on cron (${job.CronExpression})`);
            } else {
                console.error(`❌ Invalid Cron Expression for Job ${job.JobID}: ${job.CronExpression}`);
            }
        });
    } catch (err) {
        console.error('Failed to load cron jobs on startup:', err.message);
    }
}
// Start jobs when server starts
setTimeout(loadAndStartCronJobs, 5000); // Wait 5 seconds for DB connection to establish

// ---------------------------------------------------------
// JOB MANAGEMENT API ROUTES (For Angular Frontend)
// ---------------------------------------------------------

// GET all jobs
router.get('/api/mdm/jobs', async (req, res) => {
    try {
        const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
        const result = await pool.request().query(`SELECT * FROM [MDM].[dbo].[MDM_ScheduledJobs] ORDER BY JobID DESC`);
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// CREATE a new job
router.post('/api/mdm/jobs', async (req, res) => {
    try {
        const { jobName, environment, cronExpression } = req.body;
        if (!cron.validate(cronExpression)) return res.status(400).json({ error: "Invalid Cron Expression" });

        const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
        const result = await pool.request()
            .input('name', sql.VarChar, jobName)
            .input('env', sql.VarChar, environment)
            .input('cron', sql.VarChar, cronExpression)
            .query(`
                INSERT INTO [MDM].[dbo].[MDM_ScheduledJobs] (JobName, Environment, CronExpression, IsActive)
                OUTPUT INSERTED.JobID
                VALUES (@name, @env, @cron, 1)
            `);
        
        const newJobId = result.recordset[0].JobID;

        // Start it in memory immediately
        activeCronJobs[newJobId] = cron.schedule(cronExpression, () => executeScheduledSync(newJobId, environment));
        
        res.json({ success: true, message: "Job created & started successfully." });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// TOGGLE Active Status
router.post('/api/mdm/jobs/toggle', async (req, res) => {
    try {
        const { jobId, isActive, cronExpression, environment } = req.body;
        const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
        
        await pool.request()
            .input('id', sql.Int, jobId)
            .input('active', sql.Bit, isActive ? 1 : 0)
            .query(`UPDATE [MDM].[dbo].[MDM_ScheduledJobs] SET IsActive = @active WHERE JobID = @id`);

        // Stop existing job if it's running
        if (activeCronJobs[jobId]) {
            activeCronJobs[jobId].stop();
            delete activeCronJobs[jobId];
        }

        // Restart it if toggled ON
        if (isActive) {
            activeCronJobs[jobId] = cron.schedule(cronExpression, () => executeScheduledSync(jobId, environment));
        }

        res.json({ success: true, message: isActive ? "Job Resumed" : "Job Paused" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE a job
router.delete('/api/mdm/jobs/:id', async (req, res) => {
    try {
        const jobId = req.params.id;
        const pool = await connectToSpecificServer('VHZDLQA\\DWHDBQA2K22');
        
        await pool.request()
            .input('id', sql.Int, jobId)
            .query(`DELETE FROM [MDM].[dbo].[MDM_ScheduledJobs] WHERE JobID = @id`);

        // Stop and clear from memory
        if (activeCronJobs[jobId]) {
            activeCronJobs[jobId].stop();
            delete activeCronJobs[jobId];
        }

        res.json({ success: true, message: "Job deleted." });
    } catch (err) { res.status(500).json({ error: err.message }); }
});



// ---------------------------------------------------------
// MULTI-SERVER BACKGROUND ERROR MONITOR (Runs every 1 minute)
// ---------------------------------------------------------
const lastErrorCheckTimes = {}; // Stores the last check time for EACH server

cron.schedule('* * * * *', async () => {
    // Loop through every server defined in your SERVER_REGISTRY
    for (const serverKey of Object.keys(SERVER_REGISTRY)) {
        try {
            const pool = await connectToSpecificServer(serverKey);

            // 1. Initialization (First run for this specific server)
            if (!lastErrorCheckTimes[serverKey]) {
                const initResult = await pool.request().query(`
                    IF DB_ID('MDM') IS NOT NULL AND OBJECT_ID('[MDM].[dbo].[tblSPCalledLog]', 'U') IS NOT NULL
                        SELECT MAX(LogTime) as MaxTime FROM [MDM].[dbo].[tblSPCalledLog]
                    ELSE 
                        SELECT NULL as MaxTime
                `);
                
                if (initResult.recordset && initResult.recordset.length > 0) {
                    lastErrorCheckTimes[serverKey] = initResult.recordset[0].MaxTime || new Date();
                } else {
                    lastErrorCheckTimes[serverKey] = new Date(); // Table doesn't exist on this server
                }
                continue; // Skip to next server
            }

            // 2. Check for NEW errors on this server
            const query = `
                IF DB_ID('MDM') IS NOT NULL AND OBJECT_ID('[MDM].[dbo].[tblSPCalledLog]', 'U') IS NOT NULL
                BEGIN
                    SELECT ServerName, DBName, TableName, LogTime, Message 
                    FROM [MDM].[dbo].[tblSPCalledLog]
                    WHERE LogTime > @lastCheck
                    ORDER BY LogTime ASC
                END
            `;

            const result = await pool.request()
                .input('lastCheck', sql.DateTime, lastErrorCheckTimes[serverKey])
                .query(query);

            // 3. Trigger Notifications if new errors exist
            // 3. Trigger Notifications if new errors exist
            if (result.recordset && result.recordset.length > 0) {
                const newErrors = result.recordset;
                console.log(`⚠️ Found ${newErrors.length} new error(s) on ${serverKey}!`);

                if (newErrors.length > 3) {
                    const alertTitle = `MDM Sync Critical Alert: ${serverKey}`;
                    const alertMsg = `**${newErrors.length} new sync errors detected on this server!**\nPlease check the Admin Panel Logs immediately.`;
                    
                    // 💻 Windows Toast
                    notifier.notify({
                        title: alertTitle,
                        message: `${newErrors.length} new sync errors detected!`,
                        sound: true,
                        appID: 'L&T Master Data Management'
                    });

                    // 📱 Microsoft Teams Alert
                    sendTeamsAlert(alertTitle, alertMsg);

                } else {
                    newErrors.forEach(errLog => {
                        const alertTitle = `MDM Sync Error on ${serverKey}`;
                        const alertMsg = `**Table:** ${errLog.TableName} <br> **Error:** ${errLog.Message}`;

                        // 💻 Windows Toast
                        // notifier.notify({
                        //     title: `⚠️ Error on ${serverKey}`,
                        //     message: `Table: ${errLog.TableName}\nError: ${errLog.Message}`,
                        //     sound: true,
                        //     appID: 'L&T Master Data Management'
                        // });
                        // 🟢 Trigger Web Push to all Admins
                    broadcastPushNotification(
                        `🚨 MDM Sync Alert: ${serverKey}`, 
                        `${newErrors.length} new sync errors detected! Please check the logs.`
                    );

                        // 📱 Microsoft Teams Alert
                        sendTeamsAlert(alertTitle, alertMsg);
                    });
                }

                // Update the tracker for this specific server
                lastErrorCheckTimes[serverKey] = newErrors[newErrors.length - 1].LogTime;
            }

        } catch (err) {
            // Silently ignore connection failures for offline servers so the loop continues
            // console.error(`Monitor failed for ${serverKey}:`, err.message);
        }
    }
});
module.exports = router;


// // ============================================================================
// // --- ENTERPRISE HELPERS ---
// // ============================================================================
// const chunkArray = (array, size) => {
//     const chunked =[];
//     for (let i = 0; i < array.length; i += size) {
//         chunked.push(array.slice(i, i + size));
//     }
//     return chunked;
// };

// const normalizeSql = (sqlStr) => {
//     if (!sqlStr) return '';
//     return sqlStr
//         .replace(/\r\n|\n|\r/g, ' ') 
//         .replace(/\s+/g, ' ')        
//         .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
//         .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
//         .trim().toLowerCase();       
// };

// const normalizeDefault = (def) => {
//     if (!def) return '';
//     let result = def.trim();
//     while (result.startsWith('(') && result.endsWith(')')) {
//         result = result.slice(1, -1).trim();
//     }
//     return result.toLowerCase();
// };

// // ============================================================================
// // --- ENTERPRISE DB PORTING ROUTE ---
// // ============================================================================
// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     const { sourceServer, targetServer, databaseName, tableName, schema } = req.body; 
//     const db = databaseName || 'MDM_Data';                           

//     try {
//         if (!sourceServer || !targetServer) {
//             return res.status(400).json({ error: "Source and Target servers are required." });
//         }

//         console.log(`🚀 Starting ENTERPRISE Porting: ${sourceServer} -> ${targetServer}`);
//         if (tableName) console.log(`   > Single Table Mode: [${schema || 'dbo'}].[${tableName}]`);

//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES, PKS, FKS, INDEXES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (tableName) {
//             const cleanTbl = tableName.replace(/[\[\]]/g, '');
//             const cleanSch = schema ? schema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) return res.json({ success: true, message: `No tables found.`, details:[] });

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTableTarget = `[${db}].[${sch}].[${tblName}]`;

//                 await targetPool.request().query(`
//                     BEGIN TRY
//                         IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${sch}')
//                         EXEC [${db}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
//                     END TRY BEGIN CATCH END CATCH
//                 `);

//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE[' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES[${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 const idxQuery = `
//                     SELECT i.name AS IdxName, i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) + CASE WHEN ic.is_descending_key = 1 THEN ' DESC' ELSE ' ASC' END FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0 ORDER BY ic.key_ordinal FOR XML PATH('')), 1, 1, '') AS Keys,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1 ORDER BY ic.index_column_id FOR XML PATH('')), 1, 1, '') AS Includes
//                     FROM ${db}.sys.indexes i WHERE i.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND i.is_primary_key = 0 AND i.type > 0`;

//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes, srcIdxRes, tgtIdxRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery), sourcePool.request().query(idxQuery), targetPool.request().query(idxQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 // ==========================================
//                 // CASE A: TABLE MISSING (CREATE IT)
//                 // ==========================================
//                 if (tgtCols.length === 0) {
//                     console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
//                     let colDefs = srcCols.map(s => {
//                         let typeDef = s.DATA_TYPE;
//                         if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                                 let len = s.CHARACTER_MAXIMUM_LENGTH;
//                                 typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                             } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                                 typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                             }
//                         }

//                         const colla = (s.COLLATION_NAME && ['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
//                         const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                         const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                         const nullb = isPkCol ? ' NOT NULL' : (s.IS_NULLABLE === 'YES' ? ' NULL' : ' NOT NULL');
//                         const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                         if (s.IsComputed) {
//                             return `[${s.COLUMN_NAME}] AS ${s.ComputedDef}`;
//                         } else {
//                             return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
//                         }
//                     });

//                     let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT[PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
//                     let createSql = `CREATE TABLE ${fullTableTarget} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

//                     try {
//                         const reqTarget = targetPool.request();
//                         reqTarget.requestTimeout = 0;
//                         await reqTarget.query(createSql);
//                         totalTablesUpdated++;
//                         changeLog.push(`CREATED: ${sch}.${tblName}`);
//                         console.log(`      ✅ Created: ${sch}.${tblName}`);
//                     } catch (err) {
//                         console.error(`      ❌ Create Error on ${tblName}: ${err.message}`);
//                     }
//                     return; // Skip the Alter logic for this new table
//                 }

//                 // ==========================================
//                 // CASE B: TABLE EXISTS -> PATCH IT
//                 // ==========================================
//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], colDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 // --- 4A. COMPARE SOURCE COLUMNS (Add or Alter) ---
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }
//                     const colla = (s.COLLATION_NAME && ['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         // NEW COLUMN
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             let deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                             // 🟢 THE 'NOT NULL' STRING FIX:
//                             if (nullability === 'NOT NULL' && !deflt && !s.IsIdentity && !s.IsComputed) {
//                                 if (['varchar', 'nvarchar', 'char', 'nchar', 'text', 'ntext'].includes(s.DATA_TYPE)) {
//                                     deflt = ` DEFAULT ''`;
//                                 }
//                             }
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD[${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         // ALTER EXISTING COLUMN
//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTableTarget} ADD CONSTRAINT[DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const isCollaDiff =['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE) && (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTableTarget} ALTER COLUMN[${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // --- 4B. COMPARE TARGET COLUMNS (Drop Missing Columns) ---
//                 tgtCols.forEach(t => {
//                     const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
//                     if (!s) {
//                         if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${t.DefaultName}]`);
//                         scripts.colDrops.push(`ALTER TABLE ${fullTableTarget} DROP COLUMN [${t.COLUMN_NAME}]`);
//                         if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
//                     }
//                 });

//                 // --- 4C. INDEX SYNCHRONIZATION ---
//                 srcIdxRes.recordset.forEach(sIdx => {
//                     const tIdx = tgtIdxRes.recordset.find(i => i.IdxName === sIdx.IdxName);
//                     const idxDefMatch = tIdx && (sIdx.Keys === tIdx.Keys) && (sIdx.Includes === tIdx.Includes) && (sIdx.is_unique === tIdx.is_unique) && (normalizeDefault(sIdx.filter_definition) === normalizeDefault(tIdx.filter_definition));

//                     if (!tIdx || !idxDefMatch) {
//                         if (tIdx) scripts.preDrops.push(`DROP INDEX[${tIdx.IdxName}] ON ${fullTableTarget}`);
//                         let idxSql = `CREATE ${sIdx.is_unique ? 'UNIQUE ' : ''}${sIdx.type_desc === 'CLUSTERED' ? 'CLUSTERED ' : 'NONCLUSTERED '}INDEX [${sIdx.IdxName}] ON ${fullTableTarget} (${sIdx.Keys})`;
//                         if (sIdx.Includes) idxSql += ` INCLUDE (${sIdx.Includes})`;
//                         if (sIdx.has_filter) idxSql += ` WHERE ${sIdx.filter_definition}`;
//                         scripts.postAdds.push(idxSql);
//                     }
//                 });

//                 tgtIdxRes.recordset.forEach(tIdx => {
//                     const sIdx = srcIdxRes.recordset.find(i => i.IdxName === tIdx.IdxName);
//                     if (!sIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTableTarget}`);
//                 });

//                 // --- 5. ASSEMBLE AND EXECUTE TRANSACTION BLOCK ---
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     const request = targetPool.request();
//                     request.requestTimeout = 0; 
                    
//                     // 🟢 DEADLOCK RETRY LOGIC
//                     let retries = 3;
//                     while (retries > 0) {
//                         try {
//                             await request.batch(transactionScript);
//                             totalTablesUpdated++;
//                             changeLog.push(`ALTERED: ${sch}.${tblName}`);
//                             break; 
//                         } catch (err) {
//                             if (err.message.includes('deadlocked') && retries > 1) {
//                                 retries--;
//                                 await new Promise(r => setTimeout(r, Math.floor(Math.random() * 500) + 100)); 
//                             } else {
//                                 if (!err.message.includes("must be unique")) console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                                 break; 
//                             }
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         if (!tableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects...`);
//             const codeQuery = `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const[srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(codeQuery),
//                 targetPool.request().query(codeQuery)
//             ]);

//             let failedCodeObjects =[];
//             let pendingCodeObjects =[];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     pendingCodeObjects.push(srcObj);
//                 }
//             }

//             for (const obj of pendingCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0;
//                     await request.batch(`USE[${db}];\nGO\n` + script);
//                     totalCodeObjectsUpdated++;
//                     changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
//                 } catch (err) {
//                     failedCodeObjects.push(obj); 
//                 }
//             }

//             // Retry for View-on-View Dependencies
//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependencies)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         await req.batch(`USE [${db}];\nGO\n` + script);
//                         totalCodeObjectsUpdated++;
//                     } catch (err) {
//                         console.error(`❌ Code Object Error [${obj.ObjectName}]: ${err.message}`);
//                         changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });


// ============================================================================
// --- ENTERPRISE HELPERS (Ensure these are at the top of your file) ---
// ============================================================================
// const chunkArray = (array, size) => {
//     const chunked =[];
//     for (let i = 0; i < array.length; i += size) {
//         chunked.push(array.slice(i, i + size));
//     }
//     return chunked;
// };

// const normalizeSql = (sqlStr) => {
//     if (!sqlStr) return '';
//     return sqlStr
//         .replace(/\r\n|\n|\r/g, ' ') 
//         .replace(/\s+/g, ' ')        
//         .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
//         .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
//         .trim().toLowerCase();       
// };

// const normalizeDefault = (def) => {
//     if (!def) return '';
//     let result = def.trim();
//     while (result.startsWith('(') && result.endsWith(')')) {
//         result = result.slice(1, -1).trim();
//     }
//     return result.toLowerCase();
// };
// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     const { sourceServer, targetServer, databaseName, tableName, schema } = req.body; 
//     const db = databaseName || 'MDM_Data';                           

//     try {
//         if (!sourceServer || !targetServer) {
//             return res.status(400).json({ error: "Source and Target servers are required." });
//         }

//         console.log(`🚀 Starting PARALLEL Porting: ${sourceServer} -> ${targetServer}`);
//         if (tableName) console.log(`   > Single Table Mode:[${schema || 'dbo'}].[${tableName}]`);

//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES & INDEXES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (tableName) {
//             const cleanTbl = tableName.replace(/[\[\]]/g, '');
//             const cleanSch = schema ? schema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) return res.json({ success: true, message: `No tables found.`, details:[] });

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTableTarget = `[${db}].[${sch}].[${tblName}]`;

//                 await targetPool.request().query(`
//                     BEGIN TRY
//                         IF NOT EXISTS (SELECT 1 FROM[${db}].sys.schemas WHERE name = '${sch}')
//                         EXEC [${db}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
//                     END TRY BEGIN CATCH END CATCH
//                 `);

//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE[' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 // 🟢 RESTORED: Index Queries
//                 const idxQuery = `
//                     SELECT i.name AS IdxName, i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) + CASE WHEN ic.is_descending_key = 1 THEN ' DESC' ELSE ' ASC' END FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0 ORDER BY ic.key_ordinal FOR XML PATH('')), 1, 1, '') AS Keys,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1 ORDER BY ic.index_column_id FOR XML PATH('')), 1, 1, '') AS Includes
//                     FROM ${db}.sys.indexes i WHERE i.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND i.is_primary_key = 0 AND i.type > 0`;

//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes, srcIdxRes, tgtIdxRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery), sourcePool.request().query(idxQuery), targetPool.request().query(idxQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 // ==========================================
//                 // CASE A: TABLE DOES NOT EXIST IN TARGET (CREATE IT)
//                 // ==========================================
//                 if (tgtCols.length === 0) {
//                     console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
//                     let colDefs = srcCols.map(s => {
//                         let typeDef = s.DATA_TYPE;
//                         if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                                 let len = s.CHARACTER_MAXIMUM_LENGTH;
//                                 typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                             } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                                 typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                             }
//                         }

//                         const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
//                         const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                         const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                         const nullb = isPkCol ? ' NOT NULL' : (s.IS_NULLABLE === 'YES' ? ' NULL' : ' NOT NULL');
//                         const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                         if (s.IsComputed) {
//                             return `[${s.COLUMN_NAME}] AS ${s.ComputedDef}`;
//                         } else {
//                             return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
//                         }
//                     });

//                     let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT[PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
//                     let createSql = `CREATE TABLE ${fullTableTarget} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

//                     try {
//                         const reqTarget = targetPool.request();
//                         await reqTarget.query(createSql);
//                         totalTablesUpdated++;
//                         changeLog.push(`CREATED: ${sch}.${tblName}`);
//                         console.log(`      ✅ Created: ${sch}.${tblName}`);
//                     } catch (err) {
//                         console.error(`      ❌ Create Error on ${tblName}: ${err.message}`);
//                         changeLog.push(`ERROR Creating ${tblName}: ${err.message}`);
//                     }
//                     return; // 🟢 CRITICAL: Move to the next table so we don't try to run 'ALTER' on it
//                 }

//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], colDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 // 4A. COLUMNS, DEFAULTS & COMPUTED
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }
//                     const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             let deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                             if (nullability === 'NOT NULL' && !deflt && !s.IsIdentity && !s.IsComputed) {
//                                 if (['varchar', 'nvarchar', 'char', 'nchar', 'text', 'ntext'].includes(s.DATA_TYPE)) deflt = ` DEFAULT ''`;
//                             }
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD[${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const isCollaDiff = ['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE) && (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTableTarget} ALTER COLUMN[${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 tgtCols.forEach(t => {
//                     const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
//                     if (!s) {
//                         if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
//                         scripts.colDrops.push(`ALTER TABLE ${fullTableTarget} DROP COLUMN [${t.COLUMN_NAME}]`);
//                         if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
//                     }
//                 });

//                 // 🟢 RESTORED: INDEX SYNCHRONIZATION
//                 srcIdxRes.recordset.forEach(sIdx => {
//                     const tIdx = tgtIdxRes.recordset.find(i => i.IdxName === sIdx.IdxName);
//                     const idxDefMatch = tIdx && (sIdx.Keys === tIdx.Keys) && (sIdx.Includes === tIdx.Includes) && (sIdx.is_unique === tIdx.is_unique) && (normalizeDefault(sIdx.filter_definition) === normalizeDefault(tIdx.filter_definition));

//                     if (!tIdx || !idxDefMatch) {
//                         if (tIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTableTarget}`);
//                         let idxSql = `CREATE ${sIdx.is_unique ? 'UNIQUE ' : ''}${sIdx.type_desc === 'CLUSTERED' ? 'CLUSTERED ' : 'NONCLUSTERED '}INDEX [${sIdx.IdxName}] ON ${fullTableTarget} (${sIdx.Keys})`;
//                         if (sIdx.Includes) idxSql += ` INCLUDE (${sIdx.Includes})`;
//                         if (sIdx.has_filter) idxSql += ` WHERE ${sIdx.filter_definition}`;
//                         scripts.postAdds.push(idxSql);
//                     }
//                 });

//                 tgtIdxRes.recordset.forEach(tIdx => {
//                     const sIdx = srcIdxRes.recordset.find(i => i.IdxName === tIdx.IdxName);
//                     if (!sIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTableTarget}`);
//                 });

//                 // 5. ASSEMBLE TRANSACTION BLOCK
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     const request = targetPool.request();
//                     request.requestTimeout = 0; 
                    
//                     // ANTI-DEADLOCK RETRY LOGIC
//                     let retries = 3;
//                     while (retries > 0) {
//                         try {
//                             await request.batch(transactionScript);
//                             totalTablesUpdated++;
//                             changeLog.push(`ALTERED: ${sch}.${tblName}`);
//                             break; 
//                         } catch (err) {
//                             if (err.message.includes('deadlocked') && retries > 1) {
//                                 retries--;
//                                 await new Promise(r => setTimeout(r, Math.floor(Math.random() * 500) + 100)); 
//                             } else {
//                                 if (!err.message.includes("must be unique")) console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                                 break; 
//                             }
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         if (!tableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects (Views/Procs/Funcs)...`);
//             const getCodeQuery = (db) => `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const[srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(getCodeQuery(db)),
//                 targetPool.request().query(getCodeQuery(db))
//             ]);

//             let failedCodeObjects =[];
//             let pendingCodeObjects =[];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     pendingCodeObjects.push(srcObj);
//                 }
//             }

//             for (const obj of pendingCodeObjects) {
//                 // 🟢 FIX: We do NOT escape quotes in .batch(). We simply prepend USE DB.
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0;
//                     await request.batch(`USE [${db}];\n` + script);
//                     totalCodeObjectsUpdated++;
//                     changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
//                 } catch (err) {
//                     failedCodeObjects.push(obj); 
//                 }
//             }

//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         await req.batch(`USE [${db}];\n` + script);
//                         totalCodeObjectsUpdated++;
//                     } catch (err) {
//                         console.error(`❌ Code Object Error [${obj.ObjectName}]: ${err.message}`);
//                         changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });


// ============================================================================
// --- MANUAL TEST: ENTERPRISE DB PORTING ROUTE (Full DB + Collation) ---
// ============================================================================
// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     // 1. 🟢 MANUALLY SET YOUR SERVERS AND DATABASES HERE 🟢
//     const sourceServer = 'VHZDLQA\\DWHDBQA2K22';   
//     const sourceDbName = 'MDM_DATA';                 

//     const targetServer = 'PHZPDIEMQSDBPOC\\PHZPDSQL2K16'; 
//     const targetDbName = 'MDM_DATA_DEV';                 

//     // IF TESTING FULL DB, LEAVE THESE AS NULL
//     const testTableName = 'SAP_ITEMS'; 
//     const testSchema = 'dbo';

//     try {
//         console.log(`🚀 Starting HARDCODED Porting: [${sourceServer}].[${sourceDbName}] ->[${targetServer}].[${targetDbName}]`);

//         // 2. Connect
//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${sourceDbName}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (testTableName) {
//             const cleanTbl = testTableName.replace(/[\[\]]/g, '');
//             const cleanSch = testSchema ? testSchema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) {
//             return res.json({ success: true, message: `No tables found matching criteria in source.`, details:[] });
//         }

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTableTarget = `[${targetDbName}].[${sch}].[${tblName}]`;

//                 // 1. Ensure Schema Exists on Target
//                 await targetPool.request().query(`
//                     IF NOT EXISTS (SELECT 1 FROM [${targetDbName}].sys.schemas WHERE name = '${sch}')
//                     BEGIN
//                         EXEC [${targetDbName}].sys.sp_executesql N'CREATE SCHEMA[${sch}]';
//                     END
//                 `);

//                 // Helper functions
//                 const getColQuery = (db) => `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const getPkNameQuery = (db) => `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const getPkColsQuery = (db) => `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
//                 const getFkQuery = (db) => `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE[' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES[${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 // Fetch parallel
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes] = await Promise.all([
//                     sourcePool.request().query(getColQuery(sourceDbName)), 
//                     targetPool.request().query(getColQuery(targetDbName)),
//                     targetPool.request().query(getPkNameQuery(targetDbName)), 
//                     sourcePool.request().query(getPkColsQuery(sourceDbName)), 
//                     targetPool.request().query(getPkColsQuery(targetDbName)),
//                     targetPool.request().query(getFkQuery(targetDbName))
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 // ==========================================
//                 // CASE A: TABLE DOES NOT EXIST IN TARGET (CREATE IT)
//                 // ==========================================
//                 if (tgtCols.length === 0) {
//                     console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
//                     let colDefs = srcCols.map(s => {
//                         let typeDef = s.DATA_TYPE;
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }

//                         const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
//                         const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                         const nullb = (s.IS_NULLABLE === 'NO' || srcPkCols.includes(s.COLUMN_NAME)) ? ' NOT NULL' : ' NULL';
//                         const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                         return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
//                     });

//                     let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT[PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
//                     let createSql = `CREATE TABLE ${fullTableTarget} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

//                     try {
//                         const reqTarget = targetPool.request();
//                         await reqTarget.query(createSql);
//                         totalTablesUpdated++;
//                         changeLog.push(`CREATED: ${sch}.${tblName}`);
//                         console.log(`      ✅ Created: ${sch}.${tblName}`);
//                     } catch (err) {
//                         console.error(`      ❌ Create Error on ${tblName}: ${err.message}`);
//                     }
//                     return; // Exit current table map iteration, as it is fully created
//                 }

//                 // ==========================================
//                 // CASE B: TABLE EXISTS -> PATCH IT
//                 // ==========================================
//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], colDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 // --- 4A. COMPARE SOURCE COLUMNS (Add or Alter) ---
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }
//                     const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         // NEW COLUMN
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD[${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         // ALTER EXISTING COLUMN
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity mismatch on ${sch}.${tblName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTableTarget} ADD CONSTRAINT[DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR[${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const isCollaDiff = ['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE) && (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTableTarget} ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // --- 4B. COMPARE TARGET COLUMNS (Drop Missing Columns) ---
//                 tgtCols.forEach(t => {
//                     const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
//                     if (!s) {
//                         if (t.DefaultName) {
//                             scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
//                         }
//                         scripts.colDrops.push(`ALTER TABLE ${fullTableTarget} DROP COLUMN[${t.COLUMN_NAME}]`);
//                         if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
//                     }
//                 });

//                 // --- 5. ASSEMBLE AND EXECUTE TRANSACTION BLOCK ---
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     try {
//                         const request = targetPool.request();
//                         request.requestTimeout = 0; 
//                         await request.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`ALTERED: ${sch}.${tblName} (Changes: ${scripts.alters.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                     } catch (err) {
//                         if (!err.message.includes("must be unique")) {
//                             console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                             // 🟢 FIX: Print the hidden "Previous Errors" from SQL Server
//                             if (err.precedingErrors && err.precedingErrors.length > 0) {
//                                 err.precedingErrors.forEach(e => console.error(`   -> Hidden SQL Error: ${e.message}`));
//                             }
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         if (!testTableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects (Views/Procs/Funcs)...`);
//             const getCodeQuery = (db) => `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const[srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(getCodeQuery(sourceDbName)),
//                 targetPool.request().query(getCodeQuery(targetDbName))
//             ]);

//             let failedCodeObjects = [];
//             let pendingCodeObjects =[];

//             // Compare Code
//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     pendingCodeObjects.push(srcObj);
//                 }
//             }

//             // Execute Updates
//             for (const obj of pendingCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0;
                    
//                     // 🟢 FIX: Uses sp_executesql safely across databases
//                     const escapedScript = script.replace(/'/g, "''"); 
//                     await request.query(`EXEC [${targetDbName}].sys.sp_executesql N'${escapedScript}'`);
                    
//                     totalCodeObjectsUpdated++;
//                     changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
//                     console.log(`   ✅ Ported ${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName}`);
//                 } catch (err) {
//                     failedCodeObjects.push(obj); 
//                 }
//             }

//             // Retry for Dependencies
//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         const escapedScript = script.replace(/'/g, "''"); 
//                         await req.query(`EXEC [${targetDbName}].sys.sp_executesql N'${escapedScript}'`);
//                         totalCodeObjectsUpdated++;
//                         console.log(`   ✅ Ported ${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName}`);
//                     } catch (err) {
//                         console.error(`   ❌ Code Object Error[${obj.ObjectName}]: ${err.message}`);
//                         changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });


// ============================================================================
// --- MANUAL TEST: ENTERPRISE DB PORTING ROUTE ---
// ============================================================================
//router.post('/api/mdm/port-structure', async (req, res) => {
    
    // 1. 🟢 MANUALLY SET YOUR SERVERS AND DB HERE 🟢
    //const sourceServer = 'VHZDLQA\\DWHDBQA2K22';   // Source (Dev)
    //const targetServer = 'VHZDVSQLDEV\\VHZDVSQL2K16'; // Target (QA)
//     const db = 'MDM_Data';                           // Database name

//     // 🟢 IF YOU WANT TO TEST JUST ONE TABLE, UNCOMMENT THESE:
//     // const testTableName = 'ttpctm100175';
//     // const testSchema = 'dbo';
    
//     // IF TESTING FULL DB, LEAVE THESE AS NULL
//     const testTableName = null; 
//     const testSchema = null;

//     try {
//         console.log(`🚀 Starting HARDCODED Enterprise Porting: ${sourceServer} -> ${targetServer}`);
//         if (testTableName) console.log(`   > Single Table Mode: [${testSchema || 'dbo'}].[${testTableName}]`);

//         // 2. Connect directly using the hardcoded names
//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (testTableName) {
//             const cleanTbl = testTableName.replace(/[\[\]]/g, '');
//             const cleanSch = testSchema ? testSchema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) {
//             return res.json({ success: true, message: `No tables found matching criteria in source.`, details:[] });
//         }

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         // ⚙️ Process in Controlled Batches (10 at a time)
//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTable = `[${db}].[${sch}].[${tblName}]`;

//                 // 1. Ensure Schema Exists
//                 await targetPool.request().query(`
//                     IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${sch}')
//                     BEGIN
//                         EXEC[${db}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
//                     END
//                 `);

//                 // 2. Metadata Queries
//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
                
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT[' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 // Fetch parallel
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 // ==========================================
//                 // CASE A: TABLE DOES NOT EXIST IN TARGET (Skip, AutoCreate handles this)
//                 // ==========================================
//                 if (tgtCols.length === 0) return; 

//                 // ==========================================
//                 // CASE B: TABLE EXISTS -> PATCH IT
//                 // ==========================================
//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
                
//                 // 🟢 NEW: scripts object includes colDrops
//                 let scripts = { preDrops:[], colDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 // --- 4A. COMPARE SOURCE COLUMNS (Add or Alter) ---
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }
//                     const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         // NEW COLUMN
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         // ALTER EXISTING COLUMN
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity mismatch on ${sch}.${tblName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTable} DROP CONSTRAINT[${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTable} ADD CONSTRAINT[DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const isCollaDiff = (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTable} ALTER COLUMN[${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // --- 4B. 🟢 NEW: COMPARE TARGET COLUMNS (Drop Missing Columns) ---
//                 tgtCols.forEach(t => {
//                     const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
//                     if (!s) {
//                         // Column is GONE in Source -> DROP IT
//                         if (t.DefaultName) {
//                             scripts.preDrops.push(`ALTER TABLE ${fullTable} DROP CONSTRAINT [${t.DefaultName}]`);
//                         }
//                         scripts.colDrops.push(`ALTER TABLE ${fullTable} DROP COLUMN [${t.COLUMN_NAME}]`);
                        
//                         // If dropping a column that was in the Target PK, the PK must be rebuilt
//                         if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
//                     }
//                 });

//                 // --- 5. ASSEMBLE AND EXECUTE TRANSACTION BLOCK ---
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;

//                     // A: Drop PK and dependent Foreign Keys
//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTable} DROP CONSTRAINT [${tgtPkName}];\n`; 
//                     }
                    
//                     // B: Drop Constraints and Defaults
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
                    
//                     // C: Drop Columns (🟢 Fixes your t_dscb issue)
//                     scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
                    
//                     // D: Alter & Add Columns
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     // E: Recreate PK & Foreign Keys
//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTable} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     try {
//                         const request = targetPool.request();
//                         request.requestTimeout = 0; 
//                         await request.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`ALTERED: ${sch}.${tblName} (Added/Altered: ${scripts.alters.length}, Dropped: ${scripts.colDrops.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                         console.log(`   ✅ Success: ${sch}.${tblName} (Dropped ${scripts.colDrops.length} columns)`);
//                     } catch (err) {
//                         if (!err.message.includes("must be unique")) {
//                             console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         if (!testTableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects (Views/Procs/Funcs)...`);
//             const codeQuery = `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const[srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(codeQuery),
//                 targetPool.request().query(codeQuery)
//             ]);

//             let failedCodeObjects = [];
//             let pendingCodeObjects =[];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     pendingCodeObjects.push(srcObj);
//                 }
//             }

//             for (const obj of pendingCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0;
                    
//                     // 🟢 FIX: Execute with GO separator for batches
//                     await request.batch(`USE [${db}];\nGO\n` + script);
                    
//                     totalCodeObjectsUpdated++;
//                     changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
//                 } catch (err) {
//                     failedCodeObjects.push(obj); 
//                 }
//             }

//             // Retry for View-on-View dependencies
//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         await req.batch(`USE [${db}];\nGO\n` + script);
//                         totalCodeObjectsUpdated++;
//                         changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated (Retry).`);
//                     } catch (err) {
//                         console.error(`❌ Code Object Error[${obj.ObjectName}]: ${err.message}`);
//                         changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });


// ============================================================================
// --- MANUAL TEST: ENTERPRISE DB PORTING ROUTE (Different DBs + Collation) ---
// ============================================================================
// router.post('/api/mdm/test-enterprise-port', async (req, res) => {
    
//     // 1. 🟢 MANUALLY SET YOUR SERVERS AND DATABASES HERE 🟢
//     const sourceServer = 'VHZDLQA\\DWHDBQA2K22';   
//     const sourceDbName = 'MDM_Data';                 // Source Database

//     const targetServer = 'PHZPDIEMQSDBPOC\\PHZPDSQL2K16'; 
//     const targetDbName = 'MDM_Data_Dev';              // Target Database (Different Name)

//     // 🟢 IF YOU WANT TO TEST JUST ONE TABLE, UNCOMMENT THESE:
//     // const testTableName = 'ttcibd002175';
//     // const testSchema = 'dbo';
    
//     // IF TESTING FULL DB, LEAVE THESE AS NULL
//     const testTableName = null; 
//     const testSchema = null;

//     try {
//         console.log(`🚀 Starting HARDCODED Porting:[${sourceServer}].[${sourceDbName}] -> [${targetServer}].[${targetDbName}]`);
//         if (testTableName) console.log(`   > Single Table Mode: [${testSchema || 'dbo'}].[${testTableName}]`);

//         // 2. Connect
//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${sourceDbName}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (testTableName) {
//             const cleanTbl = testTableName.replace(/[\[\]]/g, '');
//             const cleanSch = testSchema ? testSchema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) {
//             return res.json({ success: true, message: `No tables found matching criteria in source.`, details:[] });
//         }

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
                
//                 // All execution scripts must point to the TARGET database
//                 const fullTableTarget = `[${targetDbName}].[${sch}].[${tblName}]`;

//                 // 1. Ensure Schema Exists on Target
//                 await targetPool.request().query(`
//                     IF NOT EXISTS (SELECT 1 FROM [${targetDbName}].sys.schemas WHERE name = '${sch}')
//                     BEGIN
//                         EXEC [${targetDbName}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
//                     END
//                 `);

//                 // Helper functions to generate queries for specific databases
//                 const getColQuery = (db) => `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const getPkNameQuery = (db) => `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const getPkColsQuery = (db) => `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
//                 const getFkQuery = (db) => `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE[' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES[${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 // Fetch parallel from SOURCE and TARGET
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes] = await Promise.all([
//                     sourcePool.request().query(getColQuery(sourceDbName)), 
//                     targetPool.request().query(getColQuery(targetDbName)),
//                     targetPool.request().query(getPkNameQuery(targetDbName)), 
//                     sourcePool.request().query(getPkColsQuery(sourceDbName)), 
//                     targetPool.request().query(getPkColsQuery(targetDbName)),
//                     targetPool.request().query(getFkQuery(targetDbName))
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 if (tgtCols.length === 0) return; // Skip if missing

//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], colDrops: [], alters:[], postAdds:[] };
//                 let processedCols = new Set();

//                 // --- 4A. COMPARE SOURCE COLUMNS (Add or Alter) ---
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }

//                     // 🟢 FIX: Extract Collation Logic properly
//                     const isStringCol = ['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE);
//                     const colla = (s.COLLATION_NAME && isStringCol) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         // NEW COLUMN
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             // 🟢 FIX: Adding Collation to new columns
//                             scripts.alters.push(`ALTER TABLE ${fullTableTarget} ADD[${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         // EXISTING COLUMN
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity mismatch on ${sch}.${tblName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTableTarget} ADD CONSTRAINT[DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             // 🟢 FIX: Check for Collation differences
//                             const isCollaDiff = isStringCol && (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             // If Type, Size, Collation, or Nullability changed -> ALTER COLUMN
//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTableTarget} ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // --- 4B. COMPARE TARGET COLUMNS (Drop Missing Columns) ---
//                 tgtCols.forEach(t => {
//                     const s = srcCols.find(x => x.COLUMN_NAME === t.COLUMN_NAME);
//                     if (!s) {
//                         if (t.DefaultName) {
//                             scripts.preDrops.push(`ALTER TABLE ${fullTableTarget} DROP CONSTRAINT [${t.DefaultName}]`);
//                         }
//                         scripts.colDrops.push(`ALTER TABLE ${fullTableTarget} DROP COLUMN[${t.COLUMN_NAME}]`);
//                         if (tgtPkCols.includes(t.COLUMN_NAME)) requiresPkRebuild = true;
//                     }
//                 });

//                 // --- 5. ASSEMBLE AND EXECUTE TRANSACTION BLOCK ---
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.colDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${targetDbName}];\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} DROP CONSTRAINT[${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.colDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTableTarget} ADD CONSTRAINT[${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     try {
//                         const request = targetPool.request();
//                         request.requestTimeout = 0; 
//                         await request.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`ALTERED: ${sch}.${tblName} (Added/Altered: ${scripts.alters.length}, Dropped: ${scripts.colDrops.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                     } catch (err) {
//                         if (!err.message.includes("must be unique")) {
//                             console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         if (!testTableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects (Views/Procs/Funcs)...`);
//             const getCodeQuery = (db) => `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const[srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(getCodeQuery(sourceDbName)),
//                 targetPool.request().query(getCodeQuery(targetDbName))
//             ]);

//             let failedCodeObjects = [];
//             let pendingCodeObjects =[];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     pendingCodeObjects.push(srcObj);
//                 }
//             }

//             for (const obj of pendingCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0;
//                     const escapedScript = script.replace(/'/g, "''"); 
//                     // Execute on TARGET DB
//                     await request.batch(`USE [${targetDbName}];\nGO\n` + script); 
//                     totalCodeObjectsUpdated++;
//                     changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
//                 } catch (err) {
//                     failedCodeObjects.push(obj); 
//                 }
//             }

//             // Retry for Dependencies
//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         const escapedScript = script.replace(/'/g, "''"); 
//                         await req.batch(`USE [${targetDbName}];\nGO\n` + script);
//                         totalCodeObjectsUpdated++;
//                     } catch (err) {
//                         console.error(`❌ Code Object Error [${obj.ObjectName}]: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });



// ---------------------------------------------------------
// DACPAC PORTING LOGIC (Structural Changes)
// ---------------------------------------------------------

// router.post('/api/mdm/port-structure', async (req, res) => {
//     try {
//         const { sourceEnv, targetEnv } = req.body; // e.g., 'dev', 'qa'

//         const sourceConfig = APP_CONFIG[sourceEnv];
//         const targetConfig = APP_CONFIG[targetEnv];

//         if (!sourceConfig || !targetConfig) {
//             return res.status(400).json({ error: "Invalid environment selection." });
//         }

//         // 1. Get Server Registry details to build Connection Strings
//         const srcReg = SERVER_REGISTRY[sourceConfig.mdmServer];
//         const tgtReg = SERVER_REGISTRY[targetConfig.mdmServer];

//         // 2. Build Connection Strings for SqlPackage
//         // We use MDM_Data as that is the database where your application structures live
//         const dbName = 'MDM_Data';
        
//         const srcConn = `Server=${srcReg.server};Database=${dbName};User ID=${srcReg.user};Password=${srcReg.password};TrustServerCertificate=True`;
//         const tgtConn = `Server=${tgtReg.server};Database=${dbName};User ID=${tgtReg.user};Password=${tgtReg.password};TrustServerCertificate=True`;

//         // 3. Define SqlPackage Path (Update this path based on your server install)
//         const sqlPackagePath = `"C:\\SqlPackage\\SqlPackage.exe"`;

//         console.log(`🏗️  Porting Structure: ${sourceEnv} -> ${targetEnv}`);

//         // 4. Construct Command
//         // /p:BlockOnPossibleDataLoss=False -> Critical: allows altering columns even if data exists
//         // /p:DropObjectsNotInSource=False  -> Safety: prevents deleting tables in QA that aren't in Dev yet
//         const command = `${sqlPackagePath} /Action:Publish ` +
//                         `/SourceConnectionString:"${srcConn}" ` +
//                         `/TargetConnectionString:"${tgtConn}" ` +
//                         `/p:BlockOnPossibleDataLoss=False ` +
//                         `/p:GenerateSmartDefaults=True`;

//         // 5. Execute
//         exec(command, (error, stdout, stderr) => {
//             if (error) {
//                 console.error(`❌ DACPAC Error: ${error.message}`);
//                 return res.status(500).json({ error: "Structural porting failed. Check server logs." });
//             }
//             console.log(`✅ DACPAC Success: ${stdout}`);
//             res.json({ 
//                 success: true, 
//                 message: `Structure ported from ${sourceEnv.toUpperCase()} to ${targetEnv.toUpperCase()} successfully.` 
//             });
//         });

//     } catch (err) {
//         console.error('DACPAC Route Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// // ---------------------------------------------------------
// // TEST PORTING: DW DEV -> ECOM DEV (Structure Only)
// // ---------------------------------------------------------
// const path = require('path');
// const fs = require('fs');

// router.post('/api/mdm/test-port-structure', (req, res) => {
//     // 1. Setup paths
//     const sqlPackagePath = `"C:\\SqlPackage\\SqlPackage.exe"`;
//     const tempFolder = 'C:\\temp'; // Make sure this folder exists on your server!
//     if (!fs.existsSync(tempFolder)) fs.mkdirSync(tempFolder);
    
//     const dacpacFile = path.join(tempFolder, `temp_migration_${Date.now()}.dacpac`);

//     // 2. Connection Strings
//     const srcConn = `Server=VHZDLDEV\\DWHDBDEV2K22;Database=MDM_Data;User ID=VMJ_SETUP;Password=VMJ_SETUP@1234;TrustServerCertificate=True`;
//     const tgtConn = `Server=VHZDVSQLDEV.lthed.com;Database=MDM_Data;User ID=VMJ_SETUP;Password=VMJ_SETUP@1234;TrustServerCertificate=True`;

//     // STEP 1: EXTRACT (Database -> File)
//     const extractCommand = `${sqlPackagePath} /Action:Extract /SourceConnectionString:"${srcConn}" /TargetFile:"${dacpacFile}"`;

//     // STEP 2: PUBLISH (File -> Database)
//     const publishCommand = `${sqlPackagePath} /Action:Publish /SourceFile:"${dacpacFile}" /TargetConnectionString:"${tgtConn}" ` +
//                            `/p:DropObjectsNotInSource=False ` + 
//                            `/p:BlockOnPossibleDataLoss=False ` + 
//                            `/p:GenerateSmartDefaults=True ` +
//                            `/p:AllowIncompatiblePlatform=True ` + // 🟢 BYPASS VERSION CHECK
//                            `/p:VerifyDeployment=False`;  

//     console.log("📦 Step 1: Extracting schema from DW DEV...");

//     exec(extractCommand, (error, stdout, stderr) => {
//         if (error) {
//             console.error(`❌ Extract Error: ${error.message}`);
//             return res.status(500).json({ error: "Failed to extract schema", details: stdout });
//         }

//         console.log("🚀 Step 2: Publishing schema to ECOM DEV...");
        
//         exec(publishCommand, (error2, stdout2, stderr2) => {
//             // Clean up: delete the temp dacpac file after use
//             if (fs.existsSync(dacpacFile)) fs.unlinkSync(dacpacFile);

//             if (error2) {
//                 console.error(`❌ Publish Error: ${error2.message}`);
//                 return res.status(500).json({ error: "Failed to publish schema", details: stdout2 });
//             }

//             console.log(`✅ Porting Success!`);
//             res.json({ success: true, message: "Structure ported successfully using DACPAC (Extract + Publish)." });
//         });
//     });
// });

// ---------------------------------------------------------
// BULK DATABASE PORTING TOOL (Node.js Orchestrator)
// ---------------------------------------------------------
// router.post('/api/mdm/port-structure', async (req, res) => {
//     try {
//         const { sourceEnv, targetEnv, databaseName } = req.body; 
//         const db = databaseName || 'MDM_Data'; // Default to MDM_Data

//         const sourceConfig = APP_CONFIG[sourceEnv];
//         const targetConfig = APP_CONFIG[targetEnv];

//         if (!sourceConfig || !targetConfig) {
//             return res.status(400).json({ error: "Invalid environment selection." });
//         }

//         const sourcePool = await connectToSpecificServer(sourceConfig.mdmServer);
//         const targetPool = await connectToSpecificServer(targetConfig.mdmServer);

//         // 1. Get ALL Tables from the Source Database
//         const tablesRes = await sourcePool.request().query(`
//             SELECT TABLE_SCHEMA, TABLE_NAME 
//             FROM ${db}.INFORMATION_SCHEMA.TABLES 
//             WHERE TABLE_TYPE = 'BASE TABLE'
//         `);
//         const tables = tablesRes.recordset;

//         let totalChanges = 0;
//         let logs = [];

//         // 2. Loop through every table found in Source
//         for (const table of tables) {
//             const schema = table.TABLE_SCHEMA;
//             const tableName = table.TABLE_NAME;

//             // Fetch Metadata for this specific table from both sides
//             const metadataQuery = `
//                 SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE 
//                 FROM ${db}.INFORMATION_SCHEMA.COLUMNS 
//                 WHERE TABLE_NAME = '${tableName}' AND TABLE_SCHEMA = '${schema}'`;

//             const [srcMeta, tgtMeta] = await Promise.all([
//                 sourcePool.request().query(metadataQuery),
//                 targetPool.request().query(metadataQuery)
//             ]);

//             const srcCols = srcRes.recordset;
//             const tgtCols = tgtRes.recordset;
//             let alterScripts = [];

//             // 3. COMPARE AND GENERATE ALTER COMMANDS
//             srcRes.recordset.forEach(s => {
//                 const t = tgtRes.recordset.find(x => x.COLUMN_NAME === s.COLUMN_NAME);

//                 if (!t) {
//                     // NEW COLUMN
//                     let typeDef = s.DATA_TYPE;
//                     if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                     else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;
//                     else if (s.NUMERIC_PRECISION) typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;

//                     alterScripts.push(`ALTER TABLE [${db}].[${schema}].[${tableName}] ADD [${s.COLUMN_NAME}] ${typeDef} NULL`);
//                 } 
//                 else if (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH || s.DATA_TYPE !== t.DATA_TYPE) {
//                     // SIZE INCREASE OR TYPE CHANGE
//                     let typeDef = s.DATA_TYPE;
//                     if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                     else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;

//                     alterScripts.push(`ALTER TABLE [${db}].[${schema}].[${tableName}] ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef}`);
//                 }
//             });

//             // 4. EXECUTE FOR THIS TABLE
//             if (alterScripts.length > 0) {
//                 const request = targetPool.request();
//                 for (const script of alterScripts) {
//                     await request.query(script);
//                     totalChanges++;
//                 }
//                 logs.push(`Updated ${schema}.${tableName} (${alterScripts.length} changes)`);
//             }
//         }

//         res.json({ 
//             success: true, 
//             message: `Porting Complete. Applied ${totalChanges} changes across the database.`,
//             details: logs 
//         });

//     } catch (err) {
//         console.error('Bulk Porting Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });


// // ---------------------------------------------------------
// // MANUAL TEST: Port Structure (DW DEV -> DW QA)
// // ---------------------------------------------------------
// router.post('/api/mdm/port-structure', async (req, res) => {
//     // 1. MANUALLY SET YOUR SERVERS HERE
//     const sourceServer = 'VHZDLDEV\\DWHDBDEV2K22'; 
//     const targetServer = 'VHZDVSQLDEV\\VHZDVSQL2K16';
//     const dbName = 'MDM_Data';
    
//     // Choose one specific table to test first
//     const testTable = 'ActivityMaster'; 
//     const testSchema = 'AL';

//     try {
//         console.log(`🧪 Starting Manual Test: ${sourceServer} -> ${targetServer}`);

//         // 2. Connect to both pools
//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // 3. Fetch Metadata
//         const metadataQuery = `
//             SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE 
//             FROM ${dbName}.INFORMATION_SCHEMA.COLUMNS 
//             WHERE TABLE_NAME = '${testTable}' AND TABLE_SCHEMA = '${testSchema}'`;

//         const srcRes = await sourcePool.request().query(metadataQuery);
//         const tgtRes = await targetPool.request().query(metadataQuery);

//         const srcCols = srcRes.recordset;
//         const tgtCols = tgtRes.recordset;
//         let alterScripts = [];

//         // 4. Comparison Logic
//         srcCols.forEach(s => {
//             const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);

//             if (!t) {
//                 // Add missing column
//                 let typeDef = s.DATA_TYPE;
//                 if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                 else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;
                
//                 alterScripts.push(`ALTER TABLE [${dbName}].[${testSchema}].[${testTable}] ADD [${s.COLUMN_NAME}] ${typeDef} NULL`);
//             } 
//             else if (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH) {
//                 // Increase column size
//                 let typeDef = s.DATA_TYPE;
//                 if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                 else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;

//                 alterScripts.push(`ALTER TABLE [${dbName}].[${testSchema}].[${testTable}] ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef}`);
//             }
//         });

//         // 5. Execute
//         if (alterScripts.length > 0) {
//             console.log("🛠️ Scripts to execute:", alterScripts);
//             for (const script of alterScripts) {
//                 await targetPool.request().query(script);
//             }
//             res.json({ success: true, message: `Manual test complete. Applied ${alterScripts.length} changes.` });
//         } else {
//             res.json({ success: true, message: "No differences found in test table." });
//         }

//     } catch (err) {
//         console.error('❌ Manual Test Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// ---------------------------------------------------------
// MANUAL TEST: Full DB Structure Porting (DW DEV -> DW QA)
// ---------------------------------------------------------
// router.post('/api/mdm/port-structure', async (req, res) => {
//     // 1. MANUALLY SET YOUR SERVERS AND DB (Update as needed)
//     const sourceServer = 'VHZDLDEV\\DWHDBDEV2K22'; 
//     const targetServer = 'VHZDVSQLDEV\\VHZDVSQL2K16';
//     const dbName = 'MDM_Data';

//     try {
//         console.log(`🚀 Starting TRUE DB Porting Test: ${sourceServer} -> ${targetServer}`);

//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // Fetch all tables from the SOURCE
//         const tablesQuery = `
//             SELECT TABLE_SCHEMA, TABLE_NAME 
//             FROM ${dbName}.INFORMATION_SCHEMA.TABLES 
//             WHERE TABLE_TYPE = 'BASE TABLE' 
//             AND TABLE_NAME NOT IN ('sysdiagrams')`;

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         console.log(`📋 Found ${tables.length} tables to analyze...`);

//         let totalTablesUpdated = 0;
//         let totalScriptsExecuted = 0;
//         let changeLog =[];

//         // 3. LOOP THROUGH EVERY TABLE
//         for (const table of tables) {
//             const schema = table.TABLE_SCHEMA;
//             const tableName = table.TABLE_NAME;

//             // --- METADATA QUERIES ---
//             const colQuery = `
//                 SELECT DISTINCT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE 
//                 FROM ${dbName}.INFORMATION_SCHEMA.COLUMNS 
//                 WHERE TABLE_NAME = '${tableName}' AND TABLE_SCHEMA = '${schema}'`;

//             // Query to get the NAME of the Target PK (so we can drop it)
//             const tgtPkNameQuery = `
//                 SELECT kc.name AS PK_Name FROM ${dbName}.sys.key_constraints kc
//                 JOIN ${dbName}.sys.tables t ON kc.parent_object_id = t.object_id
//                 JOIN ${dbName}.sys.schemas s ON t.schema_id = s.schema_id
//                 WHERE kc.type = 'PK' AND t.name = '${tableName}' AND s.name = '${schema}'`;

//             // Query to get the exact columns in the PK (ordered correctly)
//             const pkColsQuery = `
//                 SELECT c.name AS COLUMN_NAME FROM ${dbName}.sys.key_constraints kc
//                 JOIN ${dbName}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id
//                 JOIN ${dbName}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
//                 JOIN ${dbName}.sys.tables t ON kc.parent_object_id = t.object_id
//                 JOIN ${dbName}.sys.schemas s ON t.schema_id = s.schema_id
//                 WHERE kc.type = 'PK' AND t.name = '${tableName}' AND s.name = '${schema}'
//                 ORDER BY ic.key_ordinal`;

//             // Execute all metadata queries in parallel
//             const [srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes] = await Promise.all([
//                 sourcePool.request().query(colQuery),
//                 targetPool.request().query(colQuery),
//                 targetPool.request().query(tgtPkNameQuery),
//                 sourcePool.request().query(pkColsQuery),   // Source PK columns
//                 targetPool.request().query(pkColsQuery)    // Target PK columns
//             ]);

//             const srcCols = srcColsRes.recordset;
//             const tgtCols = tgtColsRes.recordset;
//             const tgtPkName = tgtPkNameRes.recordset.length > 0 ? tgtPkNameRes.recordset[0].PK_Name : null;
//             const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//             const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);

//             if (tgtCols.length === 0) continue; // Skip completely missing tables (handled by AutoCreate SP)

//             // --- COMPARE PRIMARY KEYS ---
//             const srcPkString = srcPkCols.join(',');
//             const tgtPkString = tgtPkCols.join(',');
//             let requiresPkRebuild = (srcPkString !== tgtPkString); // If keys changed (e.g. 1 col to 2 cols), flag for rebuild

//             let addScripts = [];
//             let alterScripts =[];
//             let processedCols = new Set();

//             // --- COMPARE COLUMNS ---
//             srcCols.forEach(s => {
//                 if (processedCols.has(s.COLUMN_NAME)) return;
//                 processedCols.add(s.COLUMN_NAME);

//                 const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
                
//                 // Helper to format data type
//                 let typeDef = s.DATA_TYPE;
//                 if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                 else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;
//                 else if (s.NUMERIC_PRECISION && !['int', 'bigint', 'bit', 'datetime', 'date'].includes(s.DATA_TYPE)) 
//                     typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;

//                 // DACPAC Rule: If column is in PK, it MUST be NOT NULL
//                 const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                 const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');

//                 if (!t) {
//                     // NEW COLUMN
//                     addScripts.push(`ALTER TABLE [${dbName}].[${schema}].[${tableName}] ADD[${s.COLUMN_NAME}] ${typeDef} ${nullability}`);
//                     if (isPkCol) requiresPkRebuild = true;
//                 } 
//                 else {
//                     // CHECK IF ALTER IS NEEDED
//                     const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || 
//                                            (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                     const isTypeDifferent = s.DATA_TYPE !== t.DATA_TYPE;
                    
//                     // If target was NULL but needs to be NOT NULL for a PK
//                     const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                     if (isSourceLarger || isTypeDifferent || needsNotNullFix) {
//                         alterScripts.push(`ALTER TABLE [${dbName}].[${schema}].[${tableName}] ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef} ${nullability}`);
                        
//                         // If we are altering a column that is currently part of the Target's PK, we MUST drop the PK first
//                         if (tgtPkCols.includes(s.COLUMN_NAME)) {
//                             requiresPkRebuild = true;
//                         }
//                     }
//                 }
//             });

//             // --- ASSEMBLE FINAL EXECUTION PLAN FOR THIS TABLE ---
//             let finalTableScripts =[];

//             // STEP A: Drop existing PK if a rebuild is required
//             if (requiresPkRebuild && tgtPkName) {
//                 finalTableScripts.push(`ALTER TABLE[${dbName}].[${schema}].[${tableName}] DROP CONSTRAINT [${tgtPkName}]`);
//             }

//             // STEP B: Execute Adds and Alters
//             finalTableScripts.push(...addScripts);
//             finalTableScripts.push(...alterScripts);

//             // STEP C: Recreate the new PK if required
//             if (requiresPkRebuild && srcPkCols.length > 0) {
//                 const pkColList = srcPkCols.map(c => `[${c}]`).join(', ');
//                 const newPkName = `PK_${tableName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`; // Ensure unique name
//                 finalTableScripts.push(`ALTER TABLE[${dbName}].[${schema}].[${tableName}] ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${pkColList})`);
//             }

//             // --- EXECUTE THE SCRIPTS ---
//             if (finalTableScripts.length > 0) {
//                 const request = targetPool.request();
//                 request.requestTimeout = 0; 
                
//                 console.log(`\n🛠️  Patching [${schema}].[${tableName}]...`);
                
//                 for (const script of finalTableScripts) {
//                     try {
//                         await request.query(script);
//                         console.log(`   ✅ Success: ${script}`);
//                         totalScriptsExecuted++;
//                     } catch (scriptErr) {
//                         console.error(`   ❌ Failed: ${script}`);
//                         console.error(`      Reason: ${scriptErr.message}`);
//                     }
//                 }
//                 totalTablesUpdated++;
//                 changeLog.push(`${schema}.${tableName} (${finalTableScripts.length} changes applied)`);
//             }
//         }

//         console.log("\n✅ Full DB Porting Process Finished.");

//         res.json({ 
//             success: true, 
//             message: `Porting finished. Updated ${totalTablesUpdated} tables with ${totalScriptsExecuted} operations.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Full DB Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

//const { exec } = require('child_process');

// ============================================================================
// --- ENTERPRISE HELPERS ---
// ============================================================================

// 1. Concurrency Batching
// const chunkArray = (array, size) => {
//     const chunked =[];
//     for (let i = 0; i < array.length; i += size) {
//         chunked.push(array.slice(i, i + size));
//     }
//     return chunked;
// };

// // 2. Normalization for Code Objects
// const normalizeSql = (sqlStr) => {
//     if (!sqlStr) return '';
//     return sqlStr
//         .replace(/\r\n|\n|\r/g, ' ') 
//         .replace(/\s+/g, ' ')        
//         .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
//         .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
//         .trim().toLowerCase();       
// };

// // 3. Normalization for Default Constraints (SQL Server adds varying parenthesis)
// const normalizeDefault = (def) => {
//     if (!def) return '';
//     while (def.startsWith('(') && def.endsWith(')')) {
//         def = def.slice(1, -1);
//     }
//     return def.trim().toLowerCase();
// };

// // ============================================================================
// // --- ENTERPRISE DB PORTING ROUTE ---
// // ============================================================================

// router.post('/api/mdm/port-structure', async (req, res) => {
//     const { sourceEnv, targetEnv, databaseName } = req.body; 
//     const db = databaseName || 'MDM_Data';

//     try {
//         const sourceConfig = APP_CONFIG[sourceEnv];
//         const targetConfig = APP_CONFIG[targetEnv];
//         if (!sourceConfig || !targetConfig) return res.status(400).json({ error: "Invalid environment." });

//         const sourcePool = await connectToSpecificServer(sourceConfig.mdmServer);
//         const targetPool = await connectToSpecificServer(targetConfig.mdmServer);

//         console.log(`🚀 Starting ENTERPRISE Porting: ${sourceEnv} -> ${targetEnv}`);

//         const tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         // ⚙️ Process in Controlled Batches (Performance + Memory Safety)
//         const tableBatches = chunkArray(tables, 10);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES (Cols, PKs, FKs, Defaults, Indexes, Computed)
//         // ====================================================================
//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const schema = table.TABLE_SCHEMA;
//                 const tableName = table.TABLE_NAME;
//                 const fullTable = `[${db}].[${schema}].[${tableName}]`;

//                 // 1. Ensure Schema Exists
//                 await targetPool.request().query(`IF SCHEMA_ID('${schema}') IS NULL EXEC('USE [${db}]; CREATE SCHEMA [${schema}]');`);

//                 // 2. Advanced Column Metadata (Identities, Computed, Defaults)
//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${schema}.${tableName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${schema}.${tableName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tableName}' AND c.TABLE_SCHEMA = '${schema}'`;

//                 // 3. Keys & Indexes Metadata
//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tableName}' AND s.name = '${schema}'`;
//                 const pkColsQuery = `SELECT c.name AS COL_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tableName}' AND s.name = '${schema}' ORDER BY ic.key_ordinal`;
                
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT[' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES[${schema}].[${tableName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${fullTable}')`;

//                 const idxQuery = `
//                     SELECT i.name AS IdxName, i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) + CASE WHEN ic.is_descending_key = 1 THEN ' DESC' ELSE ' ASC' END FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0 ORDER BY ic.key_ordinal FOR XML PATH('')), 1, 1, '') AS Keys,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1 ORDER BY ic.index_column_id FOR XML PATH('')), 1, 1, '') AS Includes
//                     FROM ${db}.sys.indexes i WHERE i.object_id = OBJECT_ID('${fullTable}') AND i.is_primary_key = 0 AND i.type > 0`;

//                 // Execute all queries in parallel
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes, srcIdxRes, tgtIdxRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery), sourcePool.request().query(idxQuery), targetPool.request().query(idxQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COL_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COL_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 if (tgtCols.length === 0) return; // Completely new tables handled by missing tables script

//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 // --- 4. COLUMN, IDENTITY, COMPUTED, & DEFAULT LOGIC ---
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     // Formatting Type
//                     let typeDef = s.DATA_TYPE;
//                     if (s.DATA_TYPE !== 'timestamp' && s.DATA_TYPE !== 'rowversion') {
//                         if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                         else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;
//                         else if (s.NUMERIC_PRECISION && !['int', 'bigint', 'bit', 'datetime', 'date'].includes(s.DATA_TYPE)) typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                     }

//                     // A. NEW COLUMN
//                     if (!t) {
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD[${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const def = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD[${s.COLUMN_NAME}] ${typeDef} ${ident} ${nullability} ${def}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     // B. EXISTING COLUMN
//                     else {
//                         // Identity Warning (Can't alter existing identity without dropping table)
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity property mismatch on ${schema}.${tableName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         // Defaults Management
//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTable} DROP CONSTRAINT [${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTable} ADD CONSTRAINT[DF_${tableName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         // Type/Length Management (Exclude Computed and Timestamps)
//                         if (!s.IsComputed && s.DATA_TYPE !== 'timestamp' && s.DATA_TYPE !== 'rowversion') {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || s.DATA_TYPE !== t.DATA_TYPE || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTable} ALTER COLUMN[${s.COLUMN_NAME}] ${typeDef} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // --- 5. INDEX MANAGEMENT (Non-PK) ---
//                 srcIdxRes.recordset.forEach(sIdx => {
//                     const tIdx = tgtIdxRes.recordset.find(i => i.IdxName === sIdx.IdxName);
//                     const idxDefMatch = tIdx && (sIdx.Keys === tIdx.Keys) && (sIdx.Includes === tIdx.Includes) && (sIdx.is_unique === tIdx.is_unique) && (normalizeDefault(sIdx.filter_definition) === normalizeDefault(tIdx.filter_definition));

//                     if (!tIdx || !idxDefMatch) {
//                         if (tIdx) scripts.preDrops.push(`DROP INDEX[${tIdx.IdxName}] ON ${fullTable}`);
                        
//                         let idxSql = `CREATE ${sIdx.is_unique ? 'UNIQUE ' : ''}${sIdx.type_desc === 'CLUSTERED' ? 'CLUSTERED ' : 'NONCLUSTERED '}INDEX [${sIdx.IdxName}] ON ${fullTable} (${sIdx.Keys})`;
//                         if (sIdx.Includes) idxSql += ` INCLUDE (${sIdx.Includes})`;
//                         if (sIdx.has_filter) idxSql += ` WHERE ${sIdx.filter_definition}`;
//                         scripts.postAdds.push(idxSql);
//                     }
//                 });

//                 // --- 6. ASSEMBLE TRANSACTION BLOCK ---
//                 let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;
//                 let hasChanges = false;

//                 // 6a. Drop FKs and PKs
//                 if (requiresPkRebuild && tgtPkName) {
//                     dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; hasChanges = true; });
//                     transactionScript += `  ALTER TABLE ${fullTable} DROP CONSTRAINT [${tgtPkName}];\n`; hasChanges = true;
//                 }
                
//                 // 6b. Apply Drops, Alters, and Adds
//                 scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; hasChanges = true; });
//                 scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; hasChanges = true; });
//                 scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; hasChanges = true; });

//                 // 6c. Recreate PK and FKs
//                 if (requiresPkRebuild && srcPkCols.length > 0) {
//                     const newPkName = `PK_${tableName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                     transactionScript += `  ALTER TABLE ${fullTable} ADD CONSTRAINT[${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                     dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                 }

//                 transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                 // --- 7. EXECUTE TRANSACTION ---
//                 if (hasChanges) {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0; 
//                     try {
//                         await request.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`TABLE: ${schema}.${tableName} (Safe Transaction: PKs, FKs, Indexes, Defaults Updated)`);
//                     } catch (err) {
//                         console.error(`❌ Table Transaction Failed [${tableName}]:\n${err.message}`);
//                         changeLog.push(`ERROR on ${tableName}: ${err.message}`);
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // Includes 2-Pass Execution to Resolve Dependencies (View A depends on View B)
//         // ====================================================================
//         console.log(`📋 Phase 2: Analyzing Code Objects...`);
//         const codeQuery = `
//             SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//             FROM ${db}.sys.sql_modules m JOIN ${db}.sys.objects o ON m.object_id = o.object_id JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//             WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//             ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//         const[srcCodeRes, tgtCodeRes] = await Promise.all([sourcePool.request().query(codeQuery), targetPool.request().query(codeQuery)]);
        
//         let pendingCodeObjects =[];

//         // Identify changed objects
//         for (const srcObj of srcCodeRes.recordset) {
//             const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//             if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                 pendingCodeObjects.push(srcObj);
//             }
//         }

//         // Execution Pass 1
//         let failedCodeObjects =[];
//         for (const obj of pendingCodeObjects) {
//             let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//             try {
//                 await targetPool.request().batch(`USE [${db}];\n` + script);
//                 totalCodeObjectsUpdated++;
//             } catch (err) {
//                 failedCodeObjects.push(obj); // Save for pass 2
//             }
//         }

//         // Execution Pass 2 (Retry failed objects to resolve View-on-View dependencies)
//         if (failedCodeObjects.length > 0) {
//             console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//             for (const obj of failedCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     await targetPool.request().batch(`USE[${db}];\n` + script);
//                     totalCodeObjectsUpdated++;
//                 } catch (err) {
//                     console.error(`❌ Permanent Failure on ${obj.ObjectType} [${obj.ObjectName}]: ${err.message}`);
//                     changeLog.push(`ERROR on ${obj.ObjectName}: ${err.message}`);
//                 }
//             }
//         }

//         console.log("\n✅ Full DB Porting Process Finished.");

//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Full DB Port Fatal Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });


// // ============================================================================
// // --- ENTERPRISE HELPERS (Ensure these are at the top of your file) ---
// // ============================================================================
// const chunkArray = (array, size) => {
//     const chunked =[];
//     for (let i = 0; i < array.length; i += size) {
//         chunked.push(array.slice(i, i + size));
//     }
//     return chunked;
// };

// const normalizeSql = (sqlStr) => {
//     if (!sqlStr) return '';
//     return sqlStr
//         .replace(/\r\n|\n|\r/g, ' ') 
//         .replace(/\s+/g, ' ')        
//         .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
//         .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
//         .trim().toLowerCase();       
// };

// const normalizeDefault = (def) => {
//     if (!def) return '';
//     let result = def.trim();
//     while (result.startsWith('(') && result.endsWith(')')) {
//         result = result.slice(1, -1).trim();
//     }
//     return result.toLowerCase();
// };

// // ============================================================================
// // --- MANUAL TEST: ENTERPRISE DB PORTING ROUTE ---
// // ============================================================================

// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     // 1. 🟢 MANUALLY SET YOUR SERVERS AND DB HERE 🟢
//     const sourceServer = 'VHZDLDEV\\DWHDBDEV2K22';   // Source (Dev)
//     const targetServer = 'VHZDVSQLDEV\\VHZDVSQL2K16'; // Target (QA)
//     const db = 'MDM';                           // Database name

//     try {
//         console.log(`🚀 Starting HARDCODED Enterprise Porting: ${sourceServer} -> ${targetServer}`);

//         // 2. Connect directly using the hardcoded names
//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         const tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         // ⚙️ Process in Controlled Batches (10 at a time)
//         const tableBatches = chunkArray(tables, 10);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES (Cols, PKs, FKs, Defaults, Indexes, Computed)
//         // ====================================================================
//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const schema = table.TABLE_SCHEMA;
//                 const tableName = table.TABLE_NAME;
//                 const fullTable = `[${db}].[${schema}].[${tableName}]`;

//                 // 1. Ensure Schema Exists
//                     await targetPool.request().query(`
//                         IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${schema}')
//                         BEGIN
//                             EXEC [${db}].sys.sp_executesql N'CREATE SCHEMA [${schema}]';
//                         END
//                     `);

//                 // 2. Advanced Column Metadata (Identities, Computed, Defaults)
//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLUMN_DEFAULT,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${schema}.${tableName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${schema}.${tableName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tableName}' AND c.TABLE_SCHEMA = '${schema}'`;

//                 // 3. Keys & Indexes Metadata
//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tableName}' AND s.name = '${schema}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tableName}' AND s.name = '${schema}' ORDER BY ic.key_ordinal`;
                
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE[' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${schema}].[${tableName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk
//                     JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id
//                     JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${schema}.${tableName}')`;

//                 const idxQuery = `
//                     SELECT i.name AS IdxName, i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) + CASE WHEN ic.is_descending_key = 1 THEN ' DESC' ELSE ' ASC' END FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0 ORDER BY ic.key_ordinal FOR XML PATH('')), 1, 1, '') AS Keys,
//                            STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.index_columns ic JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 1 ORDER BY ic.index_column_id FOR XML PATH('')), 1, 1, '') AS Includes
//                     FROM ${db}.sys.indexes i WHERE i.object_id = OBJECT_ID('${db}.${schema}.${tableName}') AND i.is_primary_key = 0 AND i.type > 0`;

//                 // Execute all metadata queries in parallel
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes, srcIdxRes, tgtIdxRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery), sourcePool.request().query(idxQuery), targetPool.request().query(idxQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 if (tgtCols.length === 0) return; // Completely new tables handled by "AutoCreate" SP

//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 // --- 4. COLUMN, IDENTITY, COMPUTED, & DEFAULT LOGIC ---
//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (s.DATA_TYPE !== 'timestamp' && s.DATA_TYPE !== 'rowversion') {
//                         if (s.CHARACTER_MAXIMUM_LENGTH === -1) typeDef += '(MAX)';
//                         else if (s.CHARACTER_MAXIMUM_LENGTH) typeDef += `(${s.CHARACTER_MAXIMUM_LENGTH})`;
//                         else if (s.NUMERIC_PRECISION && !['int', 'bigint', 'bit', 'datetime', 'date'].includes(s.DATA_TYPE)) typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                     }

//                     // A. NEW COLUMN
//                     if (!t) {
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const def = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] ${typeDef} ${ident} ${nullability} ${def}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     // B. EXISTING COLUMN
//                     else {
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity property mismatch on ${schema}.${tableName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTable} DROP CONSTRAINT [${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTable} ADD CONSTRAINT[DF_${tableName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR[${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && s.DATA_TYPE !== 'timestamp' && s.DATA_TYPE !== 'rowversion') {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || s.DATA_TYPE !== t.DATA_TYPE || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTable} ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // --- 5. INDEX MANAGEMENT (Non-PK) ---
//                 srcIdxRes.recordset.forEach(sIdx => {
//                     const tIdx = tgtIdxRes.recordset.find(i => i.IdxName === sIdx.IdxName);
//                     const idxDefMatch = tIdx && (sIdx.Keys === tIdx.Keys) && (sIdx.Includes === tIdx.Includes) && (sIdx.is_unique === tIdx.is_unique) && (normalizeDefault(sIdx.filter_definition) === normalizeDefault(tIdx.filter_definition));

//                     if (!tIdx || !idxDefMatch) {
//                         if (tIdx) scripts.preDrops.push(`DROP INDEX [${tIdx.IdxName}] ON ${fullTable}`);
                        
//                         let idxSql = `CREATE ${sIdx.is_unique ? 'UNIQUE ' : ''}${sIdx.type_desc === 'CLUSTERED' ? 'CLUSTERED ' : 'NONCLUSTERED '}INDEX[${sIdx.IdxName}] ON ${fullTable} (${sIdx.Keys})`;
//                         if (sIdx.Includes) idxSql += ` INCLUDE (${sIdx.Includes})`;
//                         if (sIdx.has_filter) idxSql += ` WHERE ${sIdx.filter_definition}`;
//                         scripts.postAdds.push(idxSql);
//                     }
//                 });

//                 // --- 6. ASSEMBLE TRANSACTION BLOCK ---
//                 let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;
//                 let hasChanges = false;

//                 if (requiresPkRebuild && tgtPkName) {
//                     dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; hasChanges = true; });
//                     transactionScript += `  ALTER TABLE ${fullTable} DROP CONSTRAINT [${tgtPkName}];\n`; hasChanges = true;
//                 }
                
//                 scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; hasChanges = true; });
//                 scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; hasChanges = true; });
//                 scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; hasChanges = true; });

//                 if (requiresPkRebuild && srcPkCols.length > 0) {
//                     const newPkName = `PK_${tableName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                     transactionScript += `  ALTER TABLE ${fullTable} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                     dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                 }

//                 transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                 // --- 7. EXECUTE TRANSACTION ---
//                 if (hasChanges) {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0; 
//                     try {
//                         await request.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`TABLE: ${schema}.${tableName} (Safe Transaction: PKs, FKs, Indexes, Defaults Updated)`);
//                     } catch (err) {
//                         console.error(`❌ Table Transaction Failed [${tableName}]:\n${err.message}`);
//                         changeLog.push(`ERROR on ${tableName}: ${err.message}`);
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Views, Functions, Stored Procedures)
//         // ====================================================================
//         console.log(`📋 Phase 2: Analyzing Code Objects...`);
//         const codeQuery = `
//             SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//             FROM ${db}.sys.sql_modules m
//             JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//             JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//             WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//             ORDER BY 
//                 CASE o.type 
//                     WHEN 'V' THEN 1  -- Views first
//                     WHEN 'FN' THEN 2 -- Functions next
//                     WHEN 'IF' THEN 2 
//                     WHEN 'TF' THEN 2
//                     WHEN 'P' THEN 3  -- Stored Procs last
//                 END`;

//         const[srcCodeRes, tgtCodeRes] = await Promise.all([
//             sourcePool.request().query(codeQuery),
//             targetPool.request().query(codeQuery)
//         ]);

//         let pendingCodeObjects =[];

//         // Identify changed objects
//         for (const srcObj of srcCodeRes.recordset) {
//             const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
            
//             // Normalize and compare
//             if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                 pendingCodeObjects.push(srcObj);
//             }
//         }

//         // Execution Pass 1
//         let failedCodeObjects =[];
//         for (const obj of pendingCodeObjects) {
//             // Replace the FIRST occurrence of CREATE with CREATE OR ALTER
//             let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
            
//             try {
//                 const request = targetPool.request();
//                 request.requestTimeout = 0;
                
//                 // 🟢 THE ULTIMATE FIX: Execute via sp_executesql inside the Target DB
//                 // This completely avoids the 'USE' and 'GO' batch parsing errors.
//                 const escapedScript = script.replace(/'/g, "''"); // Escape single quotes for dynamic SQL
//                 await request.query(`EXEC [${db}].sys.sp_executesql N'${escapedScript}'`);
                
//                 totalCodeObjectsUpdated++;
//                 changeLog.push(`${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName} updated.`);
//                 console.log(`   ✅ Ported ${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName}`);
//             } catch (err) {
//                 failedCodeObjects.push(obj); // Save for Pass 2 (Dependencies)
//             }
//         }

//         // Execution Pass 2 (Retry failed objects to resolve dependencies like View-on-View)
//         if (failedCodeObjects.length > 0) {
//             console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//             for (const obj of failedCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const request = targetPool.request();
//                     request.requestTimeout = 0;
                    
//                     const escapedScript = script.replace(/'/g, "''");
//                     await request.query(`EXEC [${db}].sys.sp_executesql N'${escapedScript}'`);
                    
//                     totalCodeObjectsUpdated++;
//                     console.log(`   ✅ Ported ${obj.ObjectType}: ${obj.SchemaName}.${obj.ObjectName}`);
//                 } catch (err) {
//                     console.error(`   ❌ Permanent Failure on ${obj.ObjectType} [${obj.ObjectName}]: ${err.message}`);
//                     changeLog.push(`ERROR on ${obj.ObjectName}: ${err.message}`);
//                 }
//             }
//         }

//         console.log("\n✅ Full DB Porting Process Finished.");

//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Full DB Port Fatal Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// ============================================================================
// --- ENTERPRISE HELPERS (Ensure these are at the top of your file) ---
// ============================================================================
// const chunkArray = (array, size) => {
//     const chunked =[];
//     for (let i = 0; i < array.length; i += size) {
//         chunked.push(array.slice(i, i + size));
//     }
//     return chunked;
// };

// const normalizeSql = (sqlStr) => {
//     if (!sqlStr) return '';
//     return sqlStr
//         .replace(/\r\n|\n|\r/g, ' ') 
//         .replace(/\s+/g, ' ')        
//         .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
//         .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
//         .trim().toLowerCase();       
// };

// const normalizeDefault = (def) => {
//     if (!def) return '';
//     let result = def.trim();
//     while (result.startsWith('(') && result.endsWith(')')) {
//         result = result.slice(1, -1).trim();
//     }
//     return result.toLowerCase();
// };

// // ============================================================================
// // --- ENTERPRISE DB PORTING ROUTE (NODE.JS ORCHESTRATOR) ---
// // ============================================================================
// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     // Extract inputs. If tableName/schema are passed, it runs for a single table.
//     const { sourceEnv, targetEnv, databaseName, tableName, schema } = req.body; 
//     const db = databaseName || 'MDM_Data';                           

//     try {
//         const sourceConfig = APP_CONFIG[sourceEnv?.toLowerCase()];
//         const targetConfig = APP_CONFIG[targetEnv?.toLowerCase()];

//         if (!sourceConfig || !targetConfig) {
//             return res.status(400).json({ error: "Invalid environment selection." });
//         }

//         console.log(`🚀 Starting Node.js Enterprise Porting: ${sourceEnv} -> ${targetEnv}`);
//         if (tableName) console.log(`   > Single Table Mode: [${schema || 'dbo'}].[${tableName}]`);

//         // Connect
//         const sourcePool = await connectToSpecificServer(sourceConfig.mdmServer);
//         const targetPool = await connectToSpecificServer(targetConfig.mdmServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (tableName) {
//             const cleanTbl = tableName.replace(/[\[\]]/g, '');
//             const cleanSch = schema ? schema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) {
//             return res.json({ success: true, message: `No tables found matching criteria in source.`, details:[] });
//         }

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTable = `[${db}].[${sch}].[${tblName}]`;

//                 // 1. Ensure Schema Exists
//                 await targetPool.request().query(`
//                     IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${sch}')
//                     BEGIN
//                         EXEC[${db}].sys.sp_executesql N'CREATE SCHEMA [${sch}]';
//                     END
//                 `);

//                 // 2. Metadata Queries
//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
                
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT [' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 // Fetch parallel
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 const reqTarget = targetPool.request();
//                 reqTarget.requestTimeout = 0;

//                 // ==========================================
//                 // CASE A: TABLE DOES NOT EXIST IN TARGET
//                 // ==========================================
//                 if (tgtCols.length === 0) {
//                     console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
//                     let colDefs = srcCols.map(s => {
//                         let typeDef = s.DATA_TYPE;
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : (s.DATA_TYPE.startsWith('n') ? len / 2 : len)) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }

//                         const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
//                         const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                         const nullb = (s.IS_NULLABLE === 'NO' || srcPkCols.includes(s.COLUMN_NAME)) ? ' NOT NULL' : ' NULL';
//                         const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                         return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
//                     });

//                     let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT[PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
//                     let createSql = `CREATE TABLE ${fullTable} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

//                     try {
//                         await reqTarget.query(createSql);
//                         totalTablesUpdated++;
//                         changeLog.push(`CREATED: ${sch}.${tblName}`);
//                     } catch (err) {
//                         console.error(`❌ Create Error on ${tblName}: ${err.message}`);
//                     }
//                     return; // Done with this table
//                 }

//                 // ==========================================
//                 // CASE B: TABLE EXISTS -> PATCH IT
//                 // ==========================================
//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             typeDef += '(' + (len === -1 ? 'MAX' : (s.DATA_TYPE.startsWith('n') ? len / 2 : len)) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }
//                     const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         // 1. ADD NEW COLUMN
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD[${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         // 2. ALTER EXISTING COLUMN
//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTable} DROP CONSTRAINT[${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTable} ADD CONSTRAINT [DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const isCollaDiff = (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTable} ALTER COLUMN [${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // EXECUTE ALTER TRANSACTION
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTable} DROP CONSTRAINT [${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTable} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     try {
//                         await reqTarget.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`ALTERED: ${sch}.${tblName} (Changes: ${scripts.alters.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                     } catch (err) {
//                         if (!err.message.includes("must be unique")) {
//                             console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Only if Full DB Sync)
//         // ====================================================================
//         if (!tableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects (Views/Procs/Funcs)...`);
//             const codeQuery = `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const[srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(codeQuery),
//                 targetPool.request().query(codeQuery)
//             ]);

//             let failedCodeObjects =[];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     let script = srcObj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const request = targetPool.request();
//                         request.requestTimeout = 0;
//                         const escapedScript = script.replace(/'/g, "''"); 
//                         await request.query(`EXEC[${db}].sys.sp_executesql N'${escapedScript}'`);
//                         totalCodeObjectsUpdated++;
//                         changeLog.push(`${srcObj.ObjectType}: ${srcObj.SchemaName}.${srcObj.ObjectName} updated.`);
//                     } catch (err) {
//                         failedCodeObjects.push(srcObj); 
//                     }
//                 }
//             }

//             // Retry for View-on-View dependencies
//             for (const obj of failedCodeObjects) {
//                 let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                 try {
//                     const req = targetPool.request();
//                     req.requestTimeout = 0;
//                     const escapedScript = script.replace(/'/g, "''"); 
//                     await req.query(`EXEC [${db}].sys.sp_executesql N'${escapedScript}'`);
//                     totalCodeObjectsUpdated++;
//                 } catch (err) {
//                     changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// ============================================================================
// --- ENTERPRISE HELPERS (Ensure these are at the top of your file) ---
// ============================================================================
// const chunkArray = (array, size) => {
//     const chunked =[];
//     for (let i = 0; i < array.length; i += size) {
//         chunked.push(array.slice(i, i + size));
//     }
//     return chunked;
// };

// const normalizeSql = (sqlStr) => {
//     if (!sqlStr) return '';
//     return sqlStr
//         .replace(/\r\n|\n|\r/g, ' ') 
//         .replace(/\s+/g, ' ')        
//         .replace(/SET ANSI_NULLS (ON|OFF)\s*GO/gi, '') 
//         .replace(/SET QUOTED_IDENTIFIER (ON|OFF)\s*GO/gi, '')
//         .trim().toLowerCase();       
// };

// const normalizeDefault = (def) => {
//     if (!def) return '';
//     let result = def.trim();
//     while (result.startsWith('(') && result.endsWith(')')) {
//         result = result.slice(1, -1).trim();
//     }
//     return result.toLowerCase();
// };

// // ============================================================================
// // --- MANUAL TEST: ENTERPRISE DB PORTING ROUTE ---
// // ============================================================================
// router.post('/api/mdm/port-structure', async (req, res) => {
    
//     // 1. 🟢 MANUALLY SET YOUR SERVERS AND DB HERE 🟢
//     const sourceServer = 'VHZDLDEV\\DWHDBDEV2K22';   // Source (Dev)
//     const targetServer = 'VHZDVSQLDEV\\VHZDVSQL2K16'; // Target (QA)
//     const db = 'MDM_Data';                           // Database name

//     // 🟢 IF YOU WANT TO TEST JUST ONE TABLE, UNCOMMENT THESE:
//     // const testTableName = 'ActivityMaster';
//     // const testSchema = 'AL';
    
//     // IF TESTING FULL DB, LEAVE THESE AS NULL
//     const testTableName = null; 
//     const testSchema = null;

//     try {
//         console.log(`🚀 Starting HARDCODED Enterprise Porting: ${sourceServer} -> ${targetServer}`);
//         if (testTableName) console.log(`   > Single Table Mode: [${testSchema || 'dbo'}].[${testTableName}]`);

//         // Connect directly using the hardcoded names
//         const sourcePool = await connectToSpecificServer(sourceServer);
//         const targetPool = await connectToSpecificServer(targetServer);

//         // ====================================================================
//         // PHASE 1: TABLE STRUCTURES
//         // ====================================================================
//         let tablesQuery = `SELECT TABLE_SCHEMA, TABLE_NAME FROM ${db}.INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('sysdiagrams')`;
//         if (testTableName) {
//             const cleanTbl = testTableName.replace(/[\[\]]/g, '');
//             const cleanSch = testSchema ? testSchema.replace(/[\[\]]/g, '') : 'dbo';
//             tablesQuery += ` AND TABLE_NAME = '${cleanTbl}' AND TABLE_SCHEMA = '${cleanSch}'`;
//         }

//         const tablesResult = await sourcePool.request().query(tablesQuery);
//         const tables = tablesResult.recordset;

//         if (tables.length === 0) {
//             return res.json({ success: true, message: `No tables found matching criteria in source.`, details:[] });
//         }

//         console.log(`📋 Phase 1: Analyzing ${tables.length} Tables...`);

//         let totalTablesUpdated = 0;
//         let totalCodeObjectsUpdated = 0;
//         let changeLog =[];

//         // ⚙️ Process in Controlled Batches
//         const tableBatches = chunkArray(tables, 10);

//         for (const batch of tableBatches) {
//             await Promise.all(batch.map(async (table) => {
//                 const sch = table.TABLE_SCHEMA;
//                 const tblName = table.TABLE_NAME;
//                 const fullTable = `[${db}].[${sch}].[${tblName}]`;

//                 // 1. Ensure Schema Exists
//                 await targetPool.request().query(`
//                     IF NOT EXISTS (SELECT 1 FROM [${db}].sys.schemas WHERE name = '${sch}')
//                     BEGIN
//                         EXEC [${db}].sys.sp_executesql N'CREATE SCHEMA[${sch}]';
//                     END
//                 `);

//                 // 2. Metadata Queries
//                 const colQuery = `
//                     SELECT c.COLUMN_NAME, c.DATA_TYPE, c.CHARACTER_MAXIMUM_LENGTH, c.NUMERIC_PRECISION, c.NUMERIC_SCALE, c.IS_NULLABLE, c.COLLATION_NAME, c.ORDINAL_POSITION,
//                            COLUMNPROPERTY(OBJECT_ID('${db}.${sch}.${tblName}'), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity,
//                            dc.name AS DefaultName, dc.definition AS DefaultDef,
//                            cc.is_computed AS IsComputed, cc.definition AS ComputedDef
//                     FROM ${db}.INFORMATION_SCHEMA.COLUMNS c
//                     LEFT JOIN ${db}.sys.columns sc ON sc.object_id = OBJECT_ID('${db}.${sch}.${tblName}') AND sc.name = c.COLUMN_NAME
//                     LEFT JOIN ${db}.sys.default_constraints dc ON sc.default_object_id = dc.object_id
//                     LEFT JOIN ${db}.sys.computed_columns cc ON sc.object_id = cc.object_id AND sc.column_id = cc.column_id
//                     WHERE c.TABLE_NAME = '${tblName}' AND c.TABLE_SCHEMA = '${sch}'
//                     ORDER BY c.ORDINAL_POSITION`;

//                 const pkNameQuery = `SELECT kc.name AS PK_Name FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}'`;
//                 const pkColsQuery = `SELECT c.name AS COLUMN_NAME FROM ${db}.sys.key_constraints kc JOIN ${db}.sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id JOIN ${db}.sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id JOIN ${db}.sys.tables t ON kc.parent_object_id = t.object_id JOIN ${db}.sys.schemas s ON t.schema_id = s.schema_id WHERE kc.type = 'PK' AND t.name = '${tblName}' AND s.name = '${sch}' ORDER BY ic.key_ordinal`;
                
//                 const fkQuery = `
//                     SELECT fk.name AS FkName,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] DROP CONSTRAINT[' + fk.name + '];' AS DropScript,
//                         'ALTER TABLE [' + cs.name + '].[' + ct.name + '] ADD CONSTRAINT [' + fk.name + '] FOREIGN KEY (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.parent_object_id = c.object_id AND fkc.parent_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ') REFERENCES [${sch}].[${tblName}] (' + STUFF((SELECT ',' + QUOTENAME(c.name) FROM ${db}.sys.foreign_key_columns fkc JOIN ${db}.sys.columns c ON fkc.referenced_object_id = c.object_id AND fkc.referenced_column_id = c.column_id WHERE fkc.constraint_object_id = fk.object_id ORDER BY fkc.constraint_column_id FOR XML PATH('')), 1, 1, '') + ');' AS CreateScript
//                     FROM ${db}.sys.foreign_keys fk JOIN ${db}.sys.tables ct ON fk.parent_object_id = ct.object_id JOIN ${db}.sys.schemas cs ON ct.schema_id = cs.schema_id
//                     WHERE fk.referenced_object_id = OBJECT_ID('${db}.${sch}.${tblName}')`;

//                 // Fetch parallel
//                 const[srcColsRes, tgtColsRes, tgtPkNameRes, srcPkColsRes, tgtPkColsRes, tgtFkRes] = await Promise.all([
//                     sourcePool.request().query(colQuery), targetPool.request().query(colQuery),
//                     targetPool.request().query(pkNameQuery), sourcePool.request().query(pkColsQuery), targetPool.request().query(pkColsQuery),
//                     targetPool.request().query(fkQuery)
//                 ]);

//                 const srcCols = srcColsRes.recordset; 
//                 const tgtCols = tgtColsRes.recordset;
//                 const tgtPkName = tgtPkNameRes.recordset[0]?.PK_Name;
//                 const srcPkCols = srcPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const tgtPkCols = tgtPkColsRes.recordset.map(r => r.COLUMN_NAME);
//                 const dependentFks = tgtFkRes.recordset;

//                 const reqTarget = targetPool.request();
//                 reqTarget.requestTimeout = 0;

//                 // ==========================================
//                 // CASE A: TABLE DOES NOT EXIST IN TARGET
//                 // ==========================================
//                 if (tgtCols.length === 0) {
//                     console.log(`   🛠️ Table Missing. Creating ${sch}.${tblName}...`);
                    
//                     let colDefs = srcCols.map(s => {
//                         let typeDef = s.DATA_TYPE;
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             // 🟢 FIX: Removed the division by 2. INFORMATION_SCHEMA already gives correct length.
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }

//                         const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';
//                         const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                         const nullb = (s.IS_NULLABLE === 'NO' || srcPkCols.includes(s.COLUMN_NAME)) ? ' NOT NULL' : ' NULL';
//                         const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';

//                         return `[${s.COLUMN_NAME}] ${typeDef}${colla}${ident}${nullb}${deflt}`;
//                     });

//                     let pkDef = srcPkCols.length > 0 ? `, CONSTRAINT [PK_${tblName.replace(/\W/g,'')}_${Date.now().toString().slice(-4)}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')})` : '';
//                     let createSql = `CREATE TABLE ${fullTable} (\n  ${colDefs.join(',\n  ')}\n  ${pkDef}\n);`;

//                     try {
//                         await reqTarget.query(createSql);
//                         totalTablesUpdated++;
//                         changeLog.push(`CREATED: ${sch}.${tblName}`);
//                     } catch (err) {
//                         console.error(`❌ Create Error on ${tblName}: ${err.message}`);
//                     }
//                     return; 
//                 }

//                 // ==========================================
//                 // CASE B: TABLE EXISTS -> PATCH IT
//                 // ==========================================
//                 let requiresPkRebuild = (srcPkCols.join(',') !== tgtPkCols.join(','));
//                 let scripts = { preDrops: [], alters: [], postAdds:[] };
//                 let processedCols = new Set();

//                 srcCols.forEach(s => {
//                     if (processedCols.has(s.COLUMN_NAME)) return;
//                     processedCols.add(s.COLUMN_NAME);

//                     const t = tgtCols.find(x => x.COLUMN_NAME === s.COLUMN_NAME);
//                     const isPkCol = srcPkCols.includes(s.COLUMN_NAME);
//                     const nullability = isPkCol ? 'NOT NULL' : (s.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL');
                    
//                     let typeDef = s.DATA_TYPE;
//                     if (!['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                         if (['nvarchar','varchar','char','nchar','varbinary'].includes(s.DATA_TYPE)) {
//                             let len = s.CHARACTER_MAXIMUM_LENGTH;
//                             // 🟢 FIX: Removed the division by 2.
//                             typeDef += '(' + (len === -1 ? 'MAX' : len) + ')';
//                         } else if (['decimal','numeric'].includes(s.DATA_TYPE)) {
//                             typeDef += `(${s.NUMERIC_PRECISION},${s.NUMERIC_SCALE})`;
//                         }
//                     }
//                     const colla = (s.COLLATION_NAME &&['varchar','nvarchar','char','nchar','text','ntext'].includes(s.DATA_TYPE)) ? ` COLLATE ${s.COLLATION_NAME}` : '';

//                     if (!t) {
//                         // 1. ADD NEW COLUMN
//                         if (s.IsComputed) {
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] AS ${s.ComputedDef}`);
//                         } else {
//                             const ident = s.IsIdentity ? ' IDENTITY(1,1)' : '';
//                             const deflt = s.DefaultDef ? ` DEFAULT ${s.DefaultDef}` : '';
//                             scripts.alters.push(`ALTER TABLE ${fullTable} ADD [${s.COLUMN_NAME}] ${typeDef}${colla}${ident} ${nullability}${deflt}`);
//                             if (isPkCol) requiresPkRebuild = true;
//                         }
//                     } 
//                     else {
//                         // 2. ALTER EXISTING COLUMN
//                         if (s.IsIdentity !== t.IsIdentity) {
//                             changeLog.push(`⚠️ WARNING: Identity property mismatch on ${sch}.${tblName}.${s.COLUMN_NAME}. Cannot alter automatically.`);
//                         }

//                         if (normalizeDefault(s.DefaultDef) !== normalizeDefault(t.DefaultDef)) {
//                             if (t.DefaultName) scripts.preDrops.push(`ALTER TABLE ${fullTable} DROP CONSTRAINT [${t.DefaultName}]`);
//                             if (s.DefaultDef) scripts.postAdds.push(`ALTER TABLE ${fullTable} ADD CONSTRAINT[DF_${tblName.replace(/\W/g,'')}_${s.COLUMN_NAME}] DEFAULT ${s.DefaultDef} FOR [${s.COLUMN_NAME}]`);
//                         }

//                         if (!s.IsComputed && !['timestamp', 'rowversion'].includes(s.DATA_TYPE)) {
//                             const isSourceLarger = (s.CHARACTER_MAXIMUM_LENGTH > t.CHARACTER_MAXIMUM_LENGTH && t.CHARACTER_MAXIMUM_LENGTH !== -1) || (s.CHARACTER_MAXIMUM_LENGTH === -1 && t.CHARACTER_MAXIMUM_LENGTH !== -1);
//                             const isTypeDiff = s.DATA_TYPE !== t.DATA_TYPE;
//                             const isCollaDiff = (s.COLLATION_NAME || '') !== (t.COLLATION_NAME || '');
//                             const needsNotNullFix = isPkCol && t.IS_NULLABLE === 'YES'; 

//                             if (isSourceLarger || isTypeDiff || isCollaDiff || needsNotNullFix) {
//                                 scripts.alters.push(`ALTER TABLE ${fullTable} ALTER COLUMN[${s.COLUMN_NAME}] ${typeDef}${colla} ${nullability}`);
//                                 if (tgtPkCols.includes(s.COLUMN_NAME)) requiresPkRebuild = true;
//                             }
//                         }
//                     }
//                 });

//                 // EXECUTE ALTER TRANSACTION
//                 let hasChanges = (requiresPkRebuild && srcPkCols.length > 0) || scripts.preDrops.length > 0 || scripts.alters.length > 0 || scripts.postAdds.length > 0;
                
//                 if (hasChanges) {
//                     let transactionScript = `SET XACT_ABORT ON;\nBEGIN TRY\n  BEGIN TRAN;\n  USE [${db}];\n`;

//                     if (requiresPkRebuild && tgtPkName) {
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.DropScript}\n`; });
//                         transactionScript += `  ALTER TABLE ${fullTable} DROP CONSTRAINT [${tgtPkName}];\n`; 
//                     }
                    
//                     scripts.preDrops.forEach(s => { transactionScript += `  ${s};\n`; });
//                     scripts.alters.forEach(s =>   { transactionScript += `  ${s};\n`; });
//                     scripts.postAdds.forEach(s => { transactionScript += `  ${s};\n`; });

//                     if (requiresPkRebuild && srcPkCols.length > 0) {
//                         const newPkName = `PK_${tblName.replace(/\W/g, '')}_${Date.now().toString().slice(-4)}`;
//                         transactionScript += `  ALTER TABLE ${fullTable} ADD CONSTRAINT [${newPkName}] PRIMARY KEY (${srcPkCols.map(c => `[${c}]`).join(',')});\n`;
//                         dependentFks.forEach(fk => { transactionScript += `  ${fk.CreateScript}\n`; });
//                     }

//                     transactionScript += `  COMMIT;\nEND TRY\nBEGIN CATCH\n  IF @@TRANCOUNT > 0 ROLLBACK;\n  THROW;\nEND CATCH;`;

//                     try {
//                         await reqTarget.batch(transactionScript);
//                         totalTablesUpdated++;
//                         changeLog.push(`ALTERED: ${sch}.${tblName} (Changes: ${scripts.alters.length}, PK Rebuilt: ${requiresPkRebuild})`);
//                     } catch (err) {
//                         if (!err.message.includes("must be unique")) {
//                             console.error(`❌ Alter Error on ${tblName}: ${err.message}`);
//                         }
//                     }
//                 }
//             }));
//         }

//         // ====================================================================
//         // PHASE 2: CODE OBJECTS (Only if Full DB Sync)
//         // ====================================================================
//         if (!testTableName) {
//             console.log(`📋 Phase 2: Analyzing Code Objects (Views/Procs/Funcs)...`);
//             const codeQuery = `
//                 SELECT s.name AS SchemaName, o.name AS ObjectName, o.type AS ObjectType, m.definition AS Definition
//                 FROM ${db}.sys.sql_modules m
//                 JOIN ${db}.sys.objects o ON m.object_id = o.object_id
//                 JOIN ${db}.sys.schemas s ON o.schema_id = s.schema_id
//                 WHERE o.type IN ('V', 'FN', 'IF', 'TF', 'P')
//                 ORDER BY CASE o.type WHEN 'V' THEN 1 WHEN 'FN' THEN 2 WHEN 'IF' THEN 2 WHEN 'TF' THEN 2 WHEN 'P' THEN 3 END`;

//             const [srcCodeRes, tgtCodeRes] = await Promise.all([
//                 sourcePool.request().query(codeQuery),
//                 targetPool.request().query(codeQuery)
//             ]);

//             let failedCodeObjects =[];

//             for (const srcObj of srcCodeRes.recordset) {
//                 const tgtObj = tgtCodeRes.recordset.find(t => t.ObjectName === srcObj.ObjectName && t.SchemaName === srcObj.SchemaName);
//                 if (!tgtObj || normalizeSql(srcObj.Definition) !== normalizeSql(tgtObj.Definition)) {
//                     let script = srcObj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const request = targetPool.request();
//                         request.requestTimeout = 0;
//                         const escapedScript = script.replace(/'/g, "''"); 
//                         await request.query(`EXEC [${db}].sys.sp_executesql N'${escapedScript}'`);
//                         totalCodeObjectsUpdated++;
//                         changeLog.push(`${srcObj.ObjectType}: ${srcObj.SchemaName}.${srcObj.ObjectName} updated.`);
//                     } catch (err) {
//                         failedCodeObjects.push(srcObj); 
//                     }
//                 }
//             }

//             // Retry for View-on-View dependencies
//             if (failedCodeObjects.length > 0) {
//                 console.log(`🔄 Retrying ${failedCodeObjects.length} Code Objects (Dependency resolution)...`);
//                 for (const obj of failedCodeObjects) {
//                     let script = obj.Definition.replace(/\bCREATE\s+(PROCEDURE|PROC|FUNCTION|VIEW)\b/i, "CREATE OR ALTER $1");
//                     try {
//                         const req = targetPool.request();
//                         req.requestTimeout = 0;
//                         const escapedScript = script.replace(/'/g, "''"); 
//                         await req.query(`EXEC [${db}].sys.sp_executesql N'${escapedScript}'`);
//                         totalCodeObjectsUpdated++;
//                     } catch (err) {
//                         changeLog.push(`ERROR on Code Obj ${obj.ObjectName}: ${err.message}`);
//                     }
//                 }
//             }
//         }

//         console.log("\n✅ Node.js Porting Process Finished.");
//         res.json({ 
//             success: true, 
//             message: `Porting finished. Tables Processed: ${totalTablesUpdated}, Code Objects: ${totalCodeObjectsUpdated}.`,
//             details: changeLog
//         });

//     } catch (err) {
//         console.error('❌ Port Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });










// require('dotenv').config();
// const express = require('express');
// const sql = require('mssql');

// const router = express.Router();

// // ---------------------------------------------------------
// // 1. CONFIGURATION (Linked Servers & DB Names)
// // ---------------------------------------------------------
// const APP_CONFIG = {
//     'qa': {
//         linkToIEMQS: '[PHZPDIEMQSDBPOC\\PHZPDSQL2K16]',
//         linkToCORE:  '[VHZPDSQLDEV\\VHZSQL2K16QA]', 
//         dbNames: { iemqs: '[iemqs4_0_qa]', erpln: '[lnappqa4db]', ecom: '[miss_app]' }
//     },
//     'dev': {
//         linkToIEMQS: '[PHZPDIEMQSDBPOC\\PHZPDSQL2K16]', 
//         linkToCORE:  '[VHZDVSQLDEV\\VHZDVSQL2K16]',
//         dbNames: { iemqs: '[iemqs4_0_dev]', erpln: '[lnappdv1db]', ecom: '[misc_app]' }
//     },
//     'prod': {
//         linkToIEMQS: '[AGIEMQS]',
//         linkToCORE:  '[LNSQLAGL]',
//         dbNames: { iemqs: '[iemqs_prod]', erpln: '[lnapppddb]', ecom: '[miss_app]' }
//     }
// };

// // ---------------------------------------------------------
// // 2. SERVER REGISTRY (Physical Connections)
// // ---------------------------------------------------------
// const SERVER_REGISTRY = {
//     // --- QA SERVERS ---
//     'VHZPDSQLDEV\\VHZSQL2K16QA': {
//         user: process.env.QA_USER, password: process.env.QA_PASS,
//         server: process.env.QA_HOST,port: 1434, database: process.env.DB_NAME,
//         options: { encrypt: false, trustServerCertificate: true, useUTC: false}
//     },
//     'PHZPDIEMQSDBPOC\\PHZPDSQL2K16': {
//         user: process.env.IEMQS_USER, password: process.env.IEMQS_PASS,
//         server: process.env.IEMQS_HOST,port: 1433, database: process.env.DB_NAME,
//         options: { encrypt: false, trustServerCertificate: true, useUTC: false}
//     },

//     // --- DEV SERVERS ---
//     'VHZDVSQLDEV\\VHZDVSQL2K16': {
//         user: process.env.DEV_USER, password: process.env.DEV_PASS,
//         server: process.env.DEV_HOST,port: 1433, database: process.env.DB_NAME,
//         options: { encrypt: false, trustServerCertificate: true , useUTC: false}
//     },

//     // --- PROD SERVERS ---
//     'LNSQLAGL': {
//         user: process.env.PROD_ERPLN_USER, password: process.env.PROD_ERPLN_PASS,
//         server: process.env.PROD_ERPLN_HOST, port: 1433, database: process.env.DB_NAME,
//         options: { encrypt: false, trustServerCertificate: true , useUTC: false}
//     },
//     'LS2K16': {
//         user: process.env.PROD_ECOM_USER, password: process.env.PROD_ECOM_PASS,
//         server: process.env.PROD_ECOM_HOST, port: 1433, database: process.env.DB_NAME,
//         options: { encrypt: false, trustServerCertificate: true , useUTC: false}
//     },
//     'AGIEMQS': {
//         user: process.env.PROD_IEMQS_USER, password: process.env.PROD_IEMQS_PASS,
//         server: process.env.PROD_IEMQS_HOST, port: 1433, database: process.env.DB_NAME,
//         options: { encrypt: false, trustServerCertificate: true , useUTC: false}
//     }
// };

// // ---------------------------------------------------------
// // 3. CONNECTION MANAGER
// // ---------------------------------------------------------
// const activePools = {};

// async function connectToSpecificServer(serverName) {
//     if (activePools[serverName]) return activePools[serverName];

//     let cleanName = serverName.replace('.lthed.com', '');
//     const config = SERVER_REGISTRY[cleanName] || SERVER_REGISTRY['VHZPDSQLDEV\\VHZSQL2K16QA'];

//     if (!config) throw new Error(`Configuration not found for server: ${cleanName}`);

//     console.log(`🔌 Attempting connection to: ${cleanName}...`);
//     try {
//         const pool = new sql.ConnectionPool(config);
//         const connected = await pool.connect();
//         activePools[serverName] = connected; 
//         console.log(`✅ Connection Successful to: ${cleanName}`);
//         return connected;
//     } catch (err) {
//         console.error(`❌ Connection failed for ${serverName}`, err.message);
//         throw err;
//     }
// }

// // =================================================================
// // 4. API ROUTES
// // =================================================================

// /**
//  * GET /api/mdm/table-details
//  * Uses STATIC Queries inside Switch Case as requested.
//  */
// router.get('/api/mdm/table-details', async (req, res) => {
//     try {
//         const { primitiveId, serverId, environmentId } = req.query; 
        
//         // Get Config for correct DB Names & Links
//         const envKey = (environmentId || 'qa').toLowerCase();
//         const config = APP_CONFIG[envKey] || APP_CONFIG['qa'];

//         let query = '';

//         console.log(`[${environmentId}] Querying ${primitiveId} on ${serverId}`);

//         // --- STATIC QUERIES SWITCH ---
//         switch (primitiveId) {
            
//             case 'ECOM':
//                 // Query Structure for ECOM Target (Source is IEMQS)
//                 // Note: Replaced hardcoded [PHZPDIEMQSDBPOC...] with ${config.linkToIEMQS} so it works on Dev/Prod too
//                 query = `
//                    select distinct iif(src_dbname = '${config.dbNames.iemqs}', 'IEMQS', iif(src_dbname = '${config.dbNames.iemqs}', 'IEMQS','')) as sourceApp
//                     , isnull(d.tabledescription, a.src_tablename) as sourceData,d.tablename as tableName,
//                     c.last_user_update as sourceLastUpdated,
//                     b.last_user_update as MDMLastUpdated,  b.schemaname as [schema],
//                    a.src_dbname as [database]
//                 from ufnMDM_TableDetails(@srv) a --target
//                     left join
//                     MDM.dbo.uvwMDM_last_user_update b on a.trg_schemaname = b.schemaname and a.trg_tablename = b.tablename
//                     left join
//                     ${config.linkToIEMQS}.MDM.dbo.uvwMDM_last_user_update c on --source
//                     a.src_schemaname = c.schemaname collate database_default
//                     and a.src_tablename = c.tablename collate database_default
//                     left join
//                     tblTableName d on substring(a.src_tablename,3,8) = d.tablename collate database_default
//                 `;
//                 break;

//             case 'ERPLN':
//                 // Query Structure for ERPLN Target (Source is IEMQS)
//                 query = 
//                 `select distinct iif(src_dbname = '${config.dbNames.iemqs}', 'IEMQS', iif(src_dbname = '${config.dbNames.ecom}', 'ECOM','')) as sourceApp
//                     , isnull(d.tabledescription, a.src_tablename) as sourceData,d.tablename as tableName,
//                     c.last_user_update as sourceLastUpdated,
//                       b.last_user_update as MDMLastUpdated,  b.schemaname as [schema],
//                    a.src_dbname as [database]
//                 from ufnMDM_TableDetails(@srv) a --target
//                     left join
//                     MDM.dbo.uvwMDM_last_user_update b on a.trg_schemaname = b.schemaname and a.trg_tablename = b.tablename
//                     left join
//                     ${config.linkToIEMQS}.MDM.dbo.uvwMDM_last_user_update c on --source
//                     a.src_schemaname = c.schemaname collate database_default
//                     and a.src_tablename = c.tablename collate database_default
//                     left join
//                     tblTableName d on substring(a.src_tablename,3,8) = d.tablename collate database_default
//                 `;
//                 break;

//             case 'IEMQS':
                
//                 query = `
//                 select distinct iif(src_dbname = '${config.dbNames.erpln}', 'ERPLN', iif(src_dbname = '${config.dbNames.ecom}', 'ECOM','')) as sourceApp
//                     , isnull(d.tabledescription, a.src_tablename) as sourceData,d.tablename as tableName,
//                     c.last_user_update as sourceLastUpdated,
//                       b.last_user_update as MDMLastUpdated,  b.schemaname as [schema],
//                    a.src_dbname as [database]
//                 from ufnMDM_TableDetails(@srv) a --target
//                     left join
//                     MDM.dbo.uvwMDM_last_user_update b on a.trg_schemaname = b.schemaname and a.trg_tablename = b.tablename
//                     left join
//                     ${config.linkToCORE}.MDM.dbo.uvwMDM_last_user_update c on --source
//                     a.src_schemaname = c.schemaname collate database_default
//                     and a.src_tablename = c.tablename collate database_default
//                     left join
//                     tblTableName d on substring(a.src_tablename,3,8) = d.tablename collate database_default
//                 `
//                 break;

//             default:
//                 console.log('Unknown Primitive ID');
//                 return res.json([]);
//         }

//         const pool = await connectToSpecificServer(serverId);
//         const result = await pool.request()
//             .input('srv', sql.VarChar, `[${serverId}]`)
//             .query(query);
//         console.log(query);
//         const formattedData = result.recordset.map(row => ({
//             ...row,
//             tableName: row.tableName || 'Unknown', 
//             data: row.data || '', 
//             mdmUpdates: { [primitiveId]: row.MDMLastUpdated },
//             syncstatus: row.MDMLastUpdated >= row.sourceLastUpdated ? 'Synced' : 'Not Synced',
//             synced: 'Sync Now'
//         }));

//         res.json(formattedData);

//     } catch (err) {
//         console.error('Query Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// // ---------------------------------------------------------
// // DROPDOWNS (Systems, Environments, Servers)
// // ---------------------------------------------------------

// router.get('/api/mdm/systems', async (req, res) => {
//     try {
//         const pool = await connectToSpecificServer('VHZPDSQLDEV\\VHZSQL2K16QA');
//         const result = await pool.request().query(`SELECT DISTINCT system_name as id, system_name as name FROM [MDM].[dbo].[server_details] ORDER BY system_name`);
//         res.json(result.recordset);
//     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// });

// router.get('/api/mdm/environments', async (req, res) => {
//     try {
//         const { systemId } = req.query;
//         const pool = await connectToSpecificServer('VHZPDSQLDEV\\VHZSQL2K16QA');
//         const result = await pool.request().input('sys', sql.VarChar, systemId).query(`SELECT DISTINCT environment as id, environment as name FROM [MDM].[dbo].[server_details] WHERE system_name = @sys ORDER BY environment`);
//         res.json(result.recordset);
//     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// });

// router.get('/api/mdm/servers', async (req, res) => {
//     try {
//         const { systemId, environmentId } = req.query;
//         const pool = await connectToSpecificServer('VHZPDSQLDEV\\VHZSQL2K16QA');
//         const result = await pool.request().input('sys', sql.VarChar, systemId).input('env', sql.VarChar, environmentId).query(`SELECT DISTINCT server_name as id, server_name as name FROM [MDM].[dbo].[server_details] WHERE system_name = @sys AND environment = @env`);
//         res.json(result.recordset);
//     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// });

// // ---------------------------------------------------------
// // ADMIN ROUTES (Updates disabled as per request to focus on fetching)
// // ---------------------------------------------------------

// router.post('/api/mdm/update-remarks', async (req, res) => {
//     // Placeholder - Logic removed to fix Invalid Object Error
//     res.json({ success: true, message: 'Remarks feature disabled temporarily.' });
// });

// router.get('/api/mdm/databases', async (req, res) => {
//     try {
//         const pool = await connectToSpecificServer('VHZPDSQLDEV\\VHZSQL2K16QA');
//         const result = await pool.request().query(`SELECT name FROM sys.databases WHERE name NOT IN ('master', 'tempdb', 'model', 'msdb') ORDER BY name`);
//         res.json(result.recordset);
//     } catch (err) { res.status(500).json({ error: 'DB Error' }); }
// });

// router.post('/api/mdm/tables', async (req, res) => {
//     try {
//         const { database, schema, tableName, columns, serverId } = req.body;
//         const pool = await connectToSpecificServer(serverId || 'VHZPDSQLDEV\\VHZSQL2K16QA');

//         const colDefs = columns.map(c => {
//             let def = `[${c.name}] ${c.type}`;
//             if (c.length && !['INT','DATE','BIT'].includes(c.type)) def += `(${c.length})`;
//             def += c.nullable ? ' NULL' : ' NOT NULL';
//             if (c.pk) def += ' PRIMARY KEY';
//             return def;
//         }).join(', ');

//         const createQuery = `USE [${database}]; CREATE TABLE [${schema}].[${tableName}] (${colDefs});`;
//         await pool.request().query(createQuery);
//         res.json({ success: true, message: `Table ${tableName} created` });
//     } catch (err) { res.status(500).json({ error: err.message }); }


//     // ... existing imports

// /**
//  * Helper: Format Date for SQL (YYYY-MM-DD HH:mm:ss)
//  */
// function getBatchDateTime() {
//     return new Date().toISOString().slice(0, 19).replace('T', ' ');
// }

// // ---------------------------------------------------------
// // SYNC ROUTES
// // ---------------------------------------------------------

// /**
//  * 1. SYNC SINGLE TABLE
//  * Fetches the specific SQL script from the View and executes it.
//  */
// router.post('/api/mdm/sync-table', async (req, res) => {
//     try {
//         const { tableName, serverId } = req.body;
        
//         // Connect to the server where the View exists
//         const pool = await connectToSpecificServer(serverId || 'LS2K16');
        
//         // 1. Fetch the Sync Script for this specific table
//         // REPLACE '[Your_View_Name]' with the actual name of the view containing 'cmdsynch'
//         const scriptResult = await pool.request()
//             .input('tbl', sql.VarChar, tableName)
//             .query(`
//                 SELECT cmdsynch 
//                 FROM [MDM].[dbo].[tblMDM_Synch_SRC_TRG] -- 🔴 CHANGE THIS to your actual View Name
//                 WHERE trg_tablename = @tbl
//             `);

//         if (scriptResult.recordset.length === 0) {
//             return res.status(404).json({ error: 'Sync script not found for this table' });
//         }

//         let sqlScript = scriptResult.recordset[0].cmdsynch;
//         const batchTime = getBatchDateTime();

//         // 2. Replace the placeholder <<batchdatetime>> with actual time
//         sqlScript = sqlScript.replace(/<<batchdatetime>>/g, batchTime);

//         console.log(`🔄 Syncing table: ${tableName}...`);

//         // 3. Execute the script
//         await pool.request().query(sqlScript);

//         res.json({ success: true, message: `Table ${tableName} synced successfully.` });

//     } catch (err) {
//         console.error('Sync Failed:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });

// /**
//  * 2. SYNC ALL TABLES
//  * Loops through all rows in the View and executes scripts sequentially.
//  */
// router.post('/api/mdm/sync-all', async (req, res) => {
//     try {
//         const { serverId } = req.body;
//         const pool = await connectToSpecificServer(serverId || 'VHZPDSQLDEV\\VHZSQL2K16QA');

//         // 1. Get ALL sync scripts
        
//         const result = await pool.request().query(`
//             SELECT trg_tablename, cmdsynch 
//             FROM [MDM].[dbo].[uvw_MDM_Sync_Config] -- 🔴 CHANGE THIS to your actual View Name
//         `);

//         const tables = result.recordset;
//         const batchTime = getBatchDateTime();
//         let successCount = 0;
//         let failCount = 0;

//         console.log(`🔄 Starting Batch Sync for ${tables.length} tables...`);

//         // 2. Loop and Execute
//         for (const row of tables) {
//             try {
//                 let sqlScript = row.cmdsynch;
//                 sqlScript = sqlScript.replace(/<<batchdatetime>>/g, batchTime);

//                 await pool.request().query(sqlScript);
//                 console.log(`   ✅ Synced: ${row.trg_tablename}`);
//                 successCount++;
//             } catch (innerErr) {
//                 console.error(`   ❌ Failed: ${row.trg_tablename}`, innerErr.message);
//                 failCount++;
//             }
//         }

//         res.json({ 
//             success: true, 
//             message: `Batch Sync Completed. Success: ${successCount}, Failed: ${failCount}` 
//         });

//     } catch (err) {
//         console.error('Batch Sync Error:', err.message);
//         res.status(500).json({ error: err.message });
//     }
// });
// });

// module.exports = router;
