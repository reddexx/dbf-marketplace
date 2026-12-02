module.exports = {
    name: "Update",

    description: "A block that will update a row using the merge method into the specified table for your Surreal database.\n(If row name is provided it will create a row with format of \"TBL:ROW\")\n",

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
        {
            "id": "inserteddata",
            "name": "Inserted Data",
            "description": "Description: The data that you would like to insert. (Object is required)",
            "types": ["object"],
            "required": true
        },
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
            "name": "Query Status",
            "description": "Type: Text\n\nDescription: Gives the result text returned from Surreal Query.",
            "types": ["text"]
        },
        {
            "id": "inserteddata",
            "name": "Inserted Data",
            "description": "Type: Text\n\nDescription: Exports the data you entered.",
            "types": ["object"]
        },
    ],
    async code(cache) {
        const m_surrealconn = this.GetInputValue("surrealconn", cache)
        const m_tblname = this.GetInputValue("rowprefix", cache)
        const m_rowname = this.GetInputValue("rowname", cache)
        const m_inputdata = this.GetInputValue("inserteddata", cache)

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
                body: `UPDATE ${m_tblname}:${m_rowname} MERGE ${typeof m_inputdata === "string" ? m_inputdata : JSON.stringify(m_inputdata)};`
            });
            const data = await response.json();
            if (!response.ok) throw new Error(`SurrealDB: ${data.information ?? data.description ?? response.status}`);
            if (data[0]?.status === "ERR") throw new Error(`SurrealDB: ${data[0].result}`);
            return data[0];
        };

        this.StoreOutputValue(m_surrealconn, "surrealconn", cache);
        this.StoreOutputValue(m_inputdata, "inserteddata", cache);
        this.RunNextBlock("action", cache);
        const entry = await query();
        this.StoreOutputValue(entry?.status, "result", cache);
        this.RunNextBlock("actionawait", cache);
    }
}