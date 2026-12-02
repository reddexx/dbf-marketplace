module.exports = {
    name: "Grab Html Contents v1.0 (some sites this wont work on)",

    description: "grabs the html contents of a page and gives it to you",

    category: ".MOD",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "url",
            "name": "Website Url or name",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: the name of the website or url to get the html contents of",
            "types": ["text", "unspecified"],
            "required": true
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
            "id": "result",
            "name": "Html Code",
            "description": "Type: Action\n\nDescription: this is where the websites html code is listed!",
            "types": ["unspecified"]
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

        const browser = await puppeteer.launch({ executablePath });
        let html;
        try {
            const page = await browser.newPage();
            await page.goto(this.GetInputValue("url", cache));
            html = await page.content();
        } finally {
            await browser.close();
        }

        this.StoreOutputValue(html, "result", cache);
        this.RunNextBlock("action", cache);
    }
}