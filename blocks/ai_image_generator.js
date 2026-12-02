module.exports = {
    name: "DALL-E 2 Image Generator",

    description: "Generates an image based on the given description. By Domin0221#0001",

    category: ".MOD",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "prompt",
            "name": "Prompt",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: Description of the image you want to be generated.",
            "types": ["text", "unspecified"],
            "required": true
        }
    ],

    options: [
        {
            "id": "key",
            "name": "API key",
            "description": "Description: Your OpenAI API key.",
            "type": "TEXT",
            "required": true
        },
        {
          "id": "imagesize",
          "name": "Image Size",
          "description": "Description: The size of a generated image.",
          "type": "SELECT",
          "options": 
          {
              "1024x1024": "1024x1024",
              "512x512": "512x512",
              "256x256": "256x256"
          }
        }
    ],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
          "id": "erroraction",
          "name": "Action (Error)",
          "description": "Type: Action\n\nDescription: Executes the following blocks when an error occurs.",
          "types": ["action"]
        },
        {
            "id": "image",
            "name": "Image URL",
            "description": "Type: Text\n\nDescription: An URL to the generated image.",
            "types": ["text", "unspecified"]
        },
        {
          "id": "errormsg",
          "name": "Error Message",
          "description": "Type: Text\n\nDescription: The error message if an error occurs.",
          "types": ["text", "unspecified"]
        }
    ],

    async code(cache) {
        const prompt = this.GetInputValue("prompt", cache);
        const key = this.GetOptionValue("key", cache);

        try {
            const response = await fetch("https://api.openai.com/v1/images/generations", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${key}`
                },
                body: JSON.stringify({ model: "dall-e-2", prompt, size: this.GetOptionValue("imagesize", cache), response_format: "url" })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(`API Error: ${data.error?.message ?? response.status}`);
            this.StoreOutputValue(data.data[0].url, "image", cache);
        } catch (error) {
            this.StoreOutputValue(error.message, "errormsg", cache);
            this.RunNextBlock("erroraction", cache);
            return;
        }
        this.RunNextBlock("action", cache);
    }
}