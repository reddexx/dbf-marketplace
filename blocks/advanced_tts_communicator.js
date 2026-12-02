
module.exports = {
    name: "Advanced TTS Communicator",

    description: "Converts text to speech using Google Cloud TTS and plays it in a voice channel.",

    category: "Audio Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "voicechannel",
            "name": "Voice Channel",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The Voice Channel where the bot will join and play TTS.",
            "types": ["object", "unspecified"],
            "required": true
        },
        {
            "id": "text",
            "name": "Text",
            "description": "Acceptable Types: Text\n\nDescription: The text to convert to speech.",
            "types": ["text"],
            "required": true
        },
        {
            "id": "language",
            "name": "Language",
            "description": "Acceptable Types: Text\n\nDescription: The language code for TTS (e.g., 'en-US', 'de-DE'). Default: 'en-US'.",
            "types": ["text"]
        },
        {
            "id": "voice_type",
            "name": "Voice Type",
            "description": "Acceptable Types: Text\n\nDescription: Voice type, e.g., 'standard' or 'neural'. Default: 'standard'.",
            "types": ["text"]
        }
    ],

    options: [],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "error",
            "name": "Error",
            "description": "Type: Text\n\nDescription: Outputs an error message if something goes wrong.",
            "types": ["text"]
        }
    ],

    async code(cache) {
        const { TextToSpeechClient } = require("@google-cloud/text-to-speech");
        const fs = require("fs");
        const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus } = require("@discordjs/voice");

        const client = new TextToSpeechClient();
        const text = this.GetInputValue("text", cache);
        const language = this.GetInputValue("language", cache) || "en-US";
        const voiceType = this.GetInputValue("voice_type", cache) || "standard";
        const voiceChannel = this.GetInputValue("voicechannel", cache);

        if (!text || !voiceChannel) {
            this.StoreOutputValue("Text or Voice Channel is missing.", "error", cache);
            this.RunNextBlock("action", cache);
            return;
        }

        try {
            // Prepare TTS request
            const request = {
                input: { text },
                voice: { languageCode: language, ssmlGender: "NEUTRAL" },
                audioConfig: { audioEncoding: "MP3" },
            };

            if (voiceType === "neural") {
                request.voice.ssmlGender = "FEMALE"; // Adjust for neural voices
            }

            // Generate speech
            const [response] = await client.synthesizeSpeech(request);

            // Save the audio content to a file
            const filePath = "./tts_output.mp3";
            fs.writeFileSync(filePath, response.audioContent, "binary");

            // Join voice channel and play the TTS audio
            const connection = joinVoiceChannel({
                channelId: voiceChannel.id,
                guildId: voiceChannel.guild.id,
                adapterCreator: voiceChannel.guild.voiceAdapterCreator,
            });

            const player = createAudioPlayer();
            const resource = createAudioResource(filePath);
            connection.subscribe(player);
            player.play(resource);

            player.on(AudioPlayerStatus.Idle, () => {
                connection.destroy();
                this.RunNextBlock("action", cache);
            });

            player.on("error", (error) => {
                console.error(error);
                this.StoreOutputValue(error.message, "error", cache);
                this.RunNextBlock("action", cache);
            });
        } catch (error) {
            this.StoreOutputValue(error.message, "error", cache);
            this.RunNextBlock("action", cache);
        }
    }
};
