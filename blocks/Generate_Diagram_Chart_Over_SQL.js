module.exports = {
    name: "Send Chart to Channel",

    description: "Generates a chart using chart.js and canvas, executing a SQL query via the active database connection, and sends it to a text channel.",

    category: "Data Visualization",

    inputs: [
        {
            id: "action",
            name: "Action",
            description: "Executes this block.",
            types: ["action"]
        },
        {
            id: "channel",
            name: "Text Channel",
            description: "The Discord text channel to send the chart to.",
            types: ["object"],
            required: true
        },
        {
            id: "query",
            name: "SQL Query",
            description: "The SQL SELECT query to retrieve data.",
            types: ["text"],
            required: true
        },
        {
            id: "chart_type",
            name: "Chart Type",
            description: "The type of chart to generate (e.g., bar, line, pie). Defaults to bar.",
            types: ["text"]
        }
    ],

    options: [],

    outputs: [
        {
            id: "action",
            name: "Action",
            description: "Executes the next block.",
            types: ["action"]
        },
        {
            id: "error",
            name: "Error Message",
            description: "The error message if the chart generation or sending fails.",
            types: ["text"]
        }
    ],

    async code(cache) {

        const fs = require("fs");
        const path = require("path");


        try {
            const dbcon = this.getDBB().database;
            if (!dbcon || typeof dbcon.con.execute !== "function") {
                throw new Error("Database connection is not initialized or invalid.");
            }

            const channel = this.GetInputValue("channel", cache);
            const query = this.GetInputValue("query", cache);
            const chartType = this.GetInputValue("chart_type", cache) || "bar";

            const [rows] = await dbcon.con.execute(query);
            if (!rows || rows.length === 0) {
                throw new Error("No data returned from the query.");
            }

            // Extract labels and datasets
            const columnNames = Object.keys(rows[0]);
            const dateColumnIndex = columnNames.findIndex(col =>
                rows.some(row => !isNaN(Date.parse(row[col])))
            );

            if (dateColumnIndex === -1) {
                throw new Error("No valid date column found for labels.");
            }

            const labels = rows.map(row => new Date(row[columnNames[dateColumnIndex]]).toLocaleDateString());
            const datasets = columnNames
                .filter((_, index) => index !== dateColumnIndex)
                .map((colName, index) => ({
                    label: colName,
                    data: rows.map(row => row[colName] || 0),
                    backgroundColor: `rgba(${75 + index * 20}, ${192 - index * 15}, ${192 - index * 10}, 0.2)`,
                    borderColor: `rgba(${75 + index * 20}, ${192 - index * 15}, ${192 - index * 10}, 1)`,
                    borderWidth: 1
                }));

            // Create chart using canvas
            const { Chart } = require("chart.js/auto");
            const { createCanvas } = require("canvas");
            const canvas = createCanvas(800, 600);
            const ctx = canvas.getContext("2d");

            new Chart(ctx, {
                type: chartType,
                options: { animation: false, responsive: false },
                data: {
                    labels,
                    datasets
                }
            });

            // Save chart to file
            const filePath = path.join(__dirname, `chart_${Date.now()}.png`);
            const buffer = canvas.toBuffer("image/png");
            fs.writeFileSync(filePath, buffer);

            // Send chart to Discord
            await channel.send({
                content: "Here is your chart:",
                files: [filePath]
            });

            // Clean up file
            fs.unlinkSync(filePath);

            this.RunNextBlock("action", cache);
        } catch (error) {
            console.error("Error generating or sending chart:", error);
            this.StoreOutputValue(error.message, "error", cache);
            this.RunNextBlock("error", cache);
        }
    }
};
