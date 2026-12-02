module.exports = {
    name: "AMP API - Get Instances",
    description: "Retrieves all available instances from the AMP API and returns them as a list with their properties.",
    category: "API Stuff",
    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "The action input that triggers this block.",
            "types": ["action"],
            "required": true
        },
        {
            "id": "host",
            "name": "Host",
            "description": "The hostname or IP address of the AMP instance.",
            "types": ["text"],
            "required": true
        },
        {
            "id": "port",
            "name": "Port",
            "description": "The port number of the AMP instance.",
            "types": ["number"],
            "required": true
        },
        {
            "id": "username",
            "name": "Username",
            "description": "The username for authentication (optional).",
            "types": ["text"]
        },
        {
            "id": "password",
            "name": "Password",
            "description": "The password for authentication (optional).",
            "types": ["text"]
        },
        {
            "id": "token",
            "name": "Token",
            "description": "The authentication token (optional).",
            "types": ["text"]
        }
    ],
    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "The action output that will be executed after this block finishes.",
            "types": ["action"]
        },
        {
            "id": "instances",
            "name": "Instances",
            "description": "A list of AMP instances with their properties.",
            "types": ["list"]
        },
        {
            "id": "errorId",
            "name": "Error",
            "description": "The error message.",
            "types": ["text"]
        }
    ],
    async code(cache) {
        const { exec } = require('child_process');
        const fs = require('fs');

        let fetch;

        try {
            // Stelle sicher, dass node-fetch installiert ist
            try {
                require.resolve('node-fetch');
            } catch (e) {
                console.log("node-fetch ist nicht installiert. Installiere...");
                await new Promise((resolve, reject) => {
                    exec(`npm install node-fetch`, (err, stdout, stderr) => {
                        if (err) {
                            console.error(`Fehler beim Installieren von node-fetch: ${stderr}`);
                            reject(err);
                            return;
                        }
                        console.log(`node-fetch installiert: ${stdout}`);
                        resolve();
                    });
                });
            }

            // Dynamischer Import
            try {
                const nodeFetch = await import('node-fetch');
                fetch = nodeFetch.default ?? nodeFetch;
                console.log("node-fetch dynamisch importiert");
            } catch (e) {
                console.error("Fehler beim dynamischen Import von node-fetch:", e);
                this.StoreOutputValue("Fehler beim dynamischen Import von node-fetch: " + e.message, "errorId", cache);
                this.RunNextBlock("action", cache);
                return;
            }

            const host = this.GetInputValue("host", cache);
            const port = this.GetInputValue("port", cache);
            const username = this.GetInputValue("username", cache);
            const password = this.GetInputValue("password", cache);
            const token = this.GetInputValue("token", cache);

            let sessionID;

            if (token) {
                sessionID = token;
                console.log("Token wird verwendet:", token);
            } else {
                // 1. Authentifizieren (wenn kein Token vorhanden)
                const authResponse = await fetch(`http://${host}:${port}/API/Core/Login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'token' : '', // Token leer
                        'rememberMe' : false // rememberMe auf false
                    },
                    body: JSON.stringify({
                        username: username,
                        password: password,
                        token: "", // Token leer
                        rememberMe: false // rememberMe auf false
                    })
                });

                // Protokolliere die Antwort, bevor du versuchst, sie zu parsen
                const authText = await authResponse.text();
                console.log("Antwort vom Server (Authentifizierung):", authText);

                try {
                    const authData = JSON.parse(authText);
                    if (!authData || !authData.sessionID) {
                        console.error("Authentifizierung fehlgeschlagen:", authData);
                        this.StoreOutputValue("Authentifizierung fehlgeschlagen: " + (authData ? authData.Message : "Unknown error"), "errorId", cache);
                        this.RunNextBlock("action", cache);
                        return;
                    }
                    sessionID = authData.sessionID;
                    console.log("Authentifizierung erfolgreich. Session ID:", sessionID);
                } catch (e) {
                    console.error("Fehler beim Parsen der Authentifizierungsantwort:", e);
                    this.StoreOutputValue("Fehler beim Parsen der Authentifizierungsantwort: " + e.message, "errorId", cache);
                    this.RunNextBlock("action", cache);
                    return;
                }
            }

            // 2. Instanzen abrufen
            const getInstancesResponse = await fetch(`http://${host}:${port}/API/ADSModule/GetInstances`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    ForceIncludeSelf: false,
                    sessionID: sessionID // sessionID (kleingeschrieben)
                })
            });

            // Protokolliere die Antwort, bevor du versuchst, sie zu parsen
            const instancesText = await getInstancesResponse.text();
            console.log("Antwort vom Server (Instanzen):", instancesText);

            try {
                const instancesData = JSON.parse(instancesText);
                console.log("Instanzen Daten:", instancesData);

                // Überprüfe, ob die Antwort ein Array ist
                if (instancesData && Array.isArray(instancesData)) {
                    console.log("Instanzen erfolgreich abgerufen. Anzahl:", instancesData.length);
                    this.StoreOutputValue(instancesData, "instances", cache);
                } else {
                    console.warn("Instanzen ist kein gültiges Array:", instancesData);
                    this.StoreOutputValue("Instanzen ist kein gültiges Array", "errorId", cache);
                }
            } catch (e) {
                console.error("Fehler beim Parsen der Instanzenantwort:", e);
                this.StoreOutputValue("Fehler beim Parsen der Instanzenantwort: " + e.message, "errorId", cache);
                this.RunNextBlock("action", cache);
                return;
            }

            this.RunNextBlock("action", cache);

        } catch (error) {
            console.error("Allgemeiner Fehler:", error);
            this.StoreOutputValue(error.message, "errorId", cache);
            this.RunNextBlock("action", cache);
        }
    }
}