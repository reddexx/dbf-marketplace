module.exports = {
    name: "Select",

    description: "A block that will insert a new row into the specified table for your Surreal database.\n(If row name is provided it will create a row with format of \"TBL:ROW\")\n",

    category: "SurrealDB",

    auto_execute: false,

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"],
        },
        {
            "id": "surrealconn",
            "name": "Surreal Connection Object",
            "description": "SurrealDB Connection Object (**Use Surreal Connect block to make this object.**)",
            "types": ["object"],
            "required": true
        },
        {
            "id": "rowprefix",
            "name": "Table name",
            "description": "Name of table to edit. Ex. \"Staff\" or \"User\"\n",
            "types": ["text"],
            "required": true
        },
        {
            "id": "rowname",
            "name": "Row Name",
            "description": "Description: The name of the row in specified namespace/db. Ex. \"User UUID\" or \"Guild UUID\"\n(**This is recommended but not required**)",
            "types": ["unspecified","text","number"],
            "required": false
        },
        /* {
            "id": "inserteddata",
            "name": "Inserted Data",
            "description": "Description: The data that you would like to insert. (Object is required)",
            "types": ["object"],
            "required": true
        }, */
    ],

    options: [],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the next block if your insert was successful.",
            "types": ["action"]
        },
        {
            "id": "actionawait",
            "name": "Action Async",
            "description": "Type: Action\n\nDescription: Executes the next block if your insert was successful. (Async/Await result)",
            "types": ["action"]
        },
        {
            "id": "surrealconn",
            "name": "Surreal Connection Object",
            "description": "Type: Object\n\nDescription: SurrealDB Connection Object (user Surreal Connect block to make this object.)",
            "types": ["object"]
        },
        {
            "id": "result",
            "name": "Query Results",
            "description": "Type: Object\n\nDescription: Gives the result object returned from Surreal Query.",
            "types": ["object"]
        },
        /* {
            "id": "inserteddata",
            "name": "Inserted Data",
            "description": "Type: Text\n\nDescription: Exports the data you entered.",
            "types": ["object"]
        }, */
    ],
    async code(cache) {
        const m_surrealconn = this.GetInputValue("surrealconn", cache)
        const m_tblname = this.GetInputValue("rowprefix", cache)
        const m_rowname = this.GetInputValue("rowname", cache)

        const query = async () => {
            // ws://host/rpc of former setups is the same server
            const host = String(m_surrealconn.host).replace(/^ws/, "http").replace(/\/(rpc|sql)?\/?$/, "");
            const response = await fetch(host + "/sql", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    Authorization: "Basic " + Buffer.from(`${m_surrealconn.username}:${m_surrealconn.password}`).toString("base64"),
                    NS: m_surrealconn.namespace,
                    DB: m_surrealconn.database,
                    "surreal-ns": m_surrealconn.namespace,
                    "surreal-db": m_surrealconn.database
                },
                body: m_rowname != undefined ? `SELECT * FROM ${m_tblname} WHERE uuid = ${m_rowname};` : `SELECT * FROM ${m_tblname};`
            });
            const data = await response.json();
            if (!response.ok) throw new Error(`SurrealDB: ${data.information ?? data.description ?? response.status}`);
            if (data[0]?.status === "ERR") throw new Error(`SurrealDB: ${data[0].result}`);
            return data[0];
        };

        this.StoreOutputValue(m_surrealconn, "surrealconn", cache);

        this.RunNextBlock("action", cache);
        const entry = await query();
        this.StoreOutputValue(entry?.result, "result", cache);
        this.RunNextBlock("actionawait", cache);
    }
}