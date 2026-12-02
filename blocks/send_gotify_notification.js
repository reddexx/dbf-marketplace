module.exports = {
    name: "Send Gotify Notification",
    description: "Sends a notification to a Gotify server.",
    category: "Communication",
    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "The action input that triggers this block.",
            "types": ["action"],
            "required": true
        },
        {
            "id": "serverUrl",
            "name": "Server URL",
            "description": "The URL of the Gotify server.",
            "types": ["text"],
            "required": false // Changed to false
        },
        {
            "id": "appToken",
            "name": "App Token",
            "description": "The application token for Gotify.",
            "types": ["text"],
            "required": false // Changed to false
        },
        {
            "id": "title",
            "name": "Title",
            "description": "The title of the notification.",
            "types": ["text"],
            "required": false // Changed to false
        },
        {
            "id": "message",
            "name": "Message",
            "description": "The message content of the notification.",
            "types": ["text"],
            "required": false // Changed to false
        },
        {
            "id": "priority",
            "name": "Priority",
            "description": "The priority of the notification (0-9).",
            "types": ["number"]
        }
    ],
    options: [
        {
            "id": "serverUrlOption",
            "name": "Server URL",
            "description": "The URL of the Gotify server (default value).",
            "type": "TEXT",
            "required": false
        },
        {
            "id": "appTokenOption",
            "name": "App Token",
            "description": "The application token for Gotify (default value).",
            "type": "TEXT",
            "required": false
        },
        {
            "id": "titleOption",
            "name": "Title",
            "description": "The title of the notification (default value).",
            "type": "TEXT",
            "required": false
        },
        {
            "id": "messageOption",
            "name": "Message",
            "description": "The message content of the notification (default value).",
            "type": "TEXT",
            "required": false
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
            "id": "action_error",
            "name": "Action (Error)",
            "description": "The action output that will be executed after this block finishes.",
            "types": ["action"]
        },
        {
            "id": "success",
            "name": "Success",
            "description": "True if the notification was sent successfully, false otherwise.",
            "types": ["boolean"]
        },
        {
            "id": "error",
            "name": "Error",
            "description": "Error message if the notification failed to send.",
            "types": ["text"]
        }
    ],
    async code(cache) {
        const { exec } = require('child_process');
        const https = require('https');
        // Check and install node-fetch if not already installed
        try {
            require.resolve('node-fetch');
        } catch (e) {
            exec('npm install node-fetch', (err, stdout, stderr) => {
                if (err) {
                    console.error(`Error installing node-fetch: ${stderr}`);
                    return;
                }
                console.log(`node-fetch installed: ${stdout}`);
            });
        }
        let fetch;
        if (globalThis.fetch) {
            fetch = globalThis.fetch;
        } else {
            try {
                const fetchModule = await import('node-fetch');
                fetch = fetchModule.default;
            } catch (e) {
                console.error("Failed to import node-fetch:", e);
                this.StoreOutputValue(false, "success", cache);
                this.StoreOutputValue(`Failed to import node-fetch: ${e.message}`, "error", cache);
                this.RunNextBlock("action_error", cache);
                return;
            }
        }

        // Get values from inputs, fallback to options if input is not provided
        const serverUrl = this.GetInputValue("serverUrl", cache) || this.GetOptionValue("serverUrlOption", cache);
        const appToken = this.GetInputValue("appToken", cache) || this.GetOptionValue("appTokenOption", cache);
        const title = this.GetInputValue("title", cache) || this.GetOptionValue("titleOption", cache);
        const message = this.GetInputValue("message", cache) || this.GetOptionValue("messageOption", cache);
        const priority = this.GetInputValue("priority", cache) || 0;
    
        const postData = JSON.stringify({
            title: title,
            message: message,
            priority: priority
        });
        try {
            const response = await fetch(`${serverUrl}/message`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Gotify-Key': appToken
                },
                body: postData
            });
            if (response.ok) {
                this.StoreOutputValue(true, "success", cache);
                this.StoreOutputValue(null, "error", cache);
            } else {
                const errorData = await response.json();
                this.StoreOutputValue(false, "success", cache);
                this.StoreOutputValue(`Failed to send notification: ${errorData.error}`, "error", cache);
                this.RunNextBlock("action_error", cache);
            }
            this.RunNextBlock("action", cache);
        } catch (error) {
            console.error(error);
            this.StoreOutputValue(false, "success", cache);
            this.StoreOutputValue(error.message, "error", cache);
            this.RunNextBlock("action_error", cache);
        }
    }
};