module.exports = {
    name: "Send Split Message",

    description: "Sends a message split into chunks of up to 1800 characters, ensuring words remain intact.",

    category: "Message Stuff",

    inputs: [
        {
            id: "action",
            name: "Action",
            description: "Acceptable Types: Action\n\nDescription: Executes this block.",
            types: ["action"]
        },
        {
            id: "channel",
            name: "Channel",
            description: "Acceptable Types: Object, Unspecified\n\nDescription: The channel to send the message.",
            types: ["object", "unspecified"],
            required: true
        },
        {
            id: "text",
            name: "Text",
            description: "Acceptable Types: Text, Unspecified\n\nDescription: The text to send.",
            types: ["text", "unspecified"],
            required: true
        }
    ],

    options: [],

    outputs: [
        {
            id: "action",
            name: "Action",
            description: "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            types: ["action"]
        },
        {
            id: "messages",
            name: "Messages",
            description: "Type: List\n\nDescription: A list of the messages that were sent.",
            types: ["list"]
        }
    ],

    async code(cache) {
        const channel = this.GetInputValue("channel", cache);
        const text = this.GetInputValue("text", cache);

        if (!channel || !text) {
            throw new Error("Channel and text inputs are required.");
        }

        const MAX_LENGTH = 1800; // Maximum length per chunk
        const words = text.split(" ");
        const chunks = [];
        let currentChunk = "";

        for (const word of words) {
            if ((currentChunk + word).length > MAX_LENGTH) {
                chunks.push(currentChunk.trim());
                currentChunk = word + " ";
            } else {
                currentChunk += word + " ";
            }
        }

        if (currentChunk.trim().length > 0) {
            chunks.push(currentChunk.trim());
        }

        const messages = [];
        for (const chunk of chunks) {
            const message = await channel.send(chunk).catch(err => {
                console.error("Error sending message chunk:", err);
            });
            if (message) messages.push(message);
        }

        this.StoreOutputValue(messages, "messages", cache);
        this.RunNextBlock("action", cache);
    }
};
