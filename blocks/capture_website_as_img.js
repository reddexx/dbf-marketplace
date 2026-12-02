module.exports = {
    name: "Capture Website as Image",

    description: "Captures a Website as an Image.",

    category: "Internet Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "input",
            "name": "URL/Buffer/HTML",
            "description": "Acceptable Types: Text, Object, Unspecified\n\nDescription: The URL of the Website or the HTML Code(as Buffer)/File you want to capture.",
            "types": ["text", "object", "unspecified"],
            "required": true
        },
        {
            "id": "filename",
            "name": "Filename",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: A Filename if you want a custom one... WITHOUT .png",
            "types": ["text", "unspecified"],
        }
    ],

    options: [
        {
            "id": "filename",
            "name": "Filename",
            "description": "Description: A Filename if you want a custom one... WITHOUT .png",
            "type": "TEXT",
        },
        {
            "id": "fullpage",
            "name": "Full Page?",
            "description": "Description: Do you want to screenshot the Entire Page? WILL DISABLE HEIGHT AND WIDTH!",
            "type": "SELECT",
            "options": {
                "": "False/No",
                "true": "True/Yes"

            }
        },
        {
            "id": "blockads",
            "name": "Block Ads?",
            "description": "Description: Do you want to Block Ads?",
            "type": "SELECT",
            "options": {
                "true": "True/Yes",
                "": "False/No"
            }
        },
        {
            "id": "darkmode",
            "name": "Dark Mode?",
            "description": "Description: Should the Website use DarkMode if possible?",
            "type": "SELECT",
            "options": {
                "true": "True/Yes",
                "": "False/No"
            }
        },
        {
            "id": "removeElements",
            "name": "Remove HTML Elements",
            "description": "Description: You have the choice of hiding specific HTML Elements. (OPTIONAL)\n\nIf you have multiple things to hide use a ',' to split(NO SPACE)\n\nExample: #onetrust-consent-sdk,.header.wrap",
            "type": "TEXT"
        },
        {
            "id": "height",
            "name": "Image Height",
            "description": "Description: The Image Height. Default: 1080",
            "type": "NUMBER",
        },
        {
            "id": "width",
            "name": "Image Width",
            "description": "Description: The Image Width. Default: 1920",
            "type": "NUMBER",
        },
        {
            "id": "havingerrors",
            "name": "Did you get an Error?",
            "description": "Description: If you have an error, please Toggle this to True!",
            "type": "SELECT",
            "options": {
                "": "False/No",
                "true": "True/Yes"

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
            "id": "result",
            "name": "Attachment",
            "description": "Type: Object, Unspecified\n\nDescription: The Image Attachment of the Website.",
            "types": ["object", "unspecified"]
        }
    ],

    async code(cache) {
        const puppeteer = require('puppeteer-core');
        const fs = require('fs');
        const executablePath = [
            process.env.PUPPETEER_EXECUTABLE_PATH,
            'C:/Program Files/Google/Chrome/Application/chrome.exe',
            'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
            'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
            'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
            '/usr/bin/google-chrome',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser',
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        ].find((file) => file && fs.existsSync(file));
        if (!executablePath) throw new Error('Chrome, Edge or Chromium is required (or set PUPPETEER_EXECUTABLE_PATH).');
        const { AttachmentBuilder } = require('discord.js');

        const input = this.GetInputValue("input", cache);
        const source = Buffer.isBuffer(input) ? input.toString() : String(input);
        const filename = this.GetInputValue("filename", cache) || this.GetOptionValue("filename", cache) || "website";
        const darkMode = Boolean(this.GetOptionValue("darkmode", cache));
        const blockAds = Boolean(this.GetOptionValue("blockads", cache));
        const fullPage = Boolean(this.GetOptionValue("fullpage", cache));
        const height = parseInt(this.GetOptionValue("height", cache)) || 1080;
        const width = parseInt(this.GetOptionValue("width", cache)) || 1920;
        const removeElements = String(this.GetOptionValue("removeElements", cache) || "").split(",").map((selector) => selector.trim()).filter(Boolean);

        const browser = await puppeteer.launch({
            executablePath,
            args: this.GetOptionValue("havingerrors", cache) === "true" ? ['--no-sandbox', '--disable-setuid-sandbox'] : []
        });
        let result;
        try {
            const page = await browser.newPage();
            await page.setViewport({ width, height });
            if (darkMode) await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
            if (blockAds) {
                await page.setRequestInterception(true);
                page.on('request', (request) => (/doubleclick\.net|googlesyndication|adservice\.|adnxs\.|amazon-adsystem|taboola|outbrain/.test(request.url()) ? request.abort() : request.continue()));
            }
            if (Buffer.isBuffer(input) || source.trim().startsWith("<")) await page.setContent(source, { waitUntil: 'load' });
            else await page.goto(source, { waitUntil: 'load' });
            for (const selector of removeElements) await page.$$eval(selector, (elements) => elements.forEach((element) => element.remove()));
            result = await page.screenshot({ fullPage });
        } finally {
            await browser.close();
        }

        this.StoreOutputValue(new AttachmentBuilder(Buffer.from(result), { name: filename + ".png" }), "result", cache);
        this.RunNextBlock("action", cache);
    }
}