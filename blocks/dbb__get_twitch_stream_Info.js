module.exports = {
    name: "Get Twitch Stream info",

    description: "Triggers an event when a Twitch channel starts streaming.",


    category: "Internet Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "channel",
            "name": "Channel",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Name of the channel (Go to the channel page, click the URL then copy the name after the '@' ('https://www.youtube.com/@LiveMusicRadio' would become 'LiveMusicRadio')).",
            "types": ["text", "unspecified"],
            "required": true
        },
        {
            "id": "client_id",
            "name": "Client ID",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Name of the channel (Go to the channel page, click the URL then copy the name after the '@' ('https://www.youtube.com/@LiveMusicRadio' would become 'LiveMusicRadio')).",
            "types": ["text", "unspecified"],
            "required": true
        },
        {
            "id": "token",
            "name": "Access Token",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Name of the channel (Go to the channel page, click the URL then copy the name after the '@' ('https://www.youtube.com/@LiveMusicRadio' would become 'LiveMusicRadio')).",
            "types": ["text", "unspecified"],
            "required": true
        },
    ],

    options: [],

    outputs: [
        {
            "id": "action",
            "name": "action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "username_result",
            "name": "username",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "title_result",
            "name": "title",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "game_name_result",
            "name": "game_name",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "started_at_result",
            "name": "started_at",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["date", "undefined"]
        },
        {
            "id": "thumbnail_url_result",
            "name": "thumbnail_url",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "thumbnail_games_url_result",
            "name": "Game_Cover",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "thumbnail_User_Profile",
            "name": "User_Thumbnail",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "viewer_count_result",
            "name": "viewer_count",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["number", "undefined"]
        },
        {
            "id": "language_result",
            "name": "language",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "description_result",
            "name": "User_description",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "StreamChannelURL",
            "name": "StreamChannelURL",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "StreamStatus",
            "name": "Is Stream Live?",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["boolean", "undefined"]
        },
    ],

    async code(cache) {
        let StreamsObject, GamesObject, UsersObject, thumbnail_edited, thumbnail_Games_edited, thumbnail_User_Profile_edited, StreamChannelURL, editedstartedat;
        const channel = this.GetInputValue("channel", cache);
        const client_id = this.GetInputValue("client_id", cache);
        const token = this.GetInputValue("token", cache);

        var toDate  = await this.require('@fav/type.to-date');
        const { TwitchApi } = await this.require('node-twitch');

        const  twitch  =  new  TwitchApi ( { 
            client_id : client_id , 
            client_secret : token 
        } ) ;

        var listStreams = await twitch.getStreams({ channel: channel});
        StreamsObject = listStreams.data[listStreams.data.length - 1];

        if (listStreams.data.length == 1){

            let gameid = await StreamsObject.game_id;
            var listgames = await twitch.getGames(gameid);
            GamesObject = listgames.data[listStreams.data.length - 1];

            let userid = await StreamsObject.user_id;
            var UsersList = await twitch.getUsers(userid);
            UsersObject = UsersList.data[listStreams.data.length - 1];
            

            thumbnail_edited = await StreamsObject.thumbnail_url.replace("{width}x{height}","1024x1024");
            thumbnail_Games_edited = await GamesObject.box_art_url.replace("{width}x{height}","1024x1024");
            thumbnail_User_Profile_edited = await UsersObject.profile_image_url.replace("{width}x{height}","1024x1024");

            StreamChannelURL = "https://www.twitch.tv/" +  UsersObject.login;

            editedstartedat =toDate.RFC3339(StreamsObject.started_at);

                this.StoreOutputValue(StreamsObject.user_name, "username_result", cache);
                this.StoreOutputValue(StreamsObject.title, "title_result", cache);
                this.StoreOutputValue(StreamsObject.game_name, "game_name_result", cache);
                this.StoreOutputValue(editedstartedat, "started_at_result", cache);
                this.StoreOutputValue(thumbnail_edited, "thumbnail_url_result", cache);
                this.StoreOutputValue(thumbnail_Games_edited, "thumbnail_games_url_result", cache);
                this.StoreOutputValue(thumbnail_User_Profile_edited, "thumbnail_User_Profile", cache);
                this.StoreOutputValue(StreamsObject.viewer_count, "viewer_count_result", cache);
                this.StoreOutputValue(StreamsObject.language, "language_result", cache);
                this.StoreOutputValue(UsersObject.description, "description_result", cache);
                this.StoreOutputValue(StreamChannelURL, "StreamChannelURL", cache);
                this.StoreOutputValue(true, "StreamStatus", cache);
        }
         else 
        {
                this.StoreOutputValue(false, "StreamStatus", cache);
        }

                this.RunNextBlock("action", cache);
                      
        
    }
}