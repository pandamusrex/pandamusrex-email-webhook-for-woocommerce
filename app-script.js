function myFunction() {
  function parseMessageDate(date_in) {
    // We get Date: Fri, 11 Dec 2026 01:15:10 +0000
    // We need 0000-00-00 00:00:00

    var date_out = "";
    var split_date_in = date_in.split(/[, ]\s*/);
    date_out += split_date_in[3]; // Year
    date_out += "-";
    
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var month_index = months.indexOf(split_date_in[2]);
    if (month_index < 0) { // not found in months list
      Logger.log("WARNING: Unable to parse month in: " + date_in);
      Logger.log("WARNING: Using 01 (Jan) instead");
      month_index = 1;
    } else { // found. add one to get month number instead of 0 based index
      month_index += 1;
    }

    if (month_index < 10) {
      date_out += "0";
    }
    date_out += String(month_index);

    date_out += "-";

    var day_of_month = parseInt(split_date_in[1], 10);
    if (day_of_month < 10) {
      date_out += "0";
    }
    date_out += String(day_of_month);

    date_out += " ";
    date_out += split_date_in[4];

    return date_out;
  }
  /////////////////////////////////////////////////////////////////
  // Get API USER, PASS and URL from Script Properties
  const scriptProperties = PropertiesService.getScriptProperties();
  
  // Retrieve the value associated with the key 'myApiKey'
  const APIUSER = scriptProperties.getProperty('APIUSER');
  const APIPASS = scriptProperties.getProperty('APIPASS');
  const APIURL = scriptProperties.getProperty('APIURL');
  const KEYWORD = scriptProperties.getProperty('KEYWORD');

  if (! APIUSER) {
    Logger.log("ERROR: APIUSER not found in Script Properties. Aborting.");
    return;
  } 

  Logger.log("INFO: APIUSER = " + APIUSER);

  if (! APIPASS) {
    Logger.log("ERROR: APIPASS not found in Script Properties. Aborting.");
    return;
  } 

  if (! APIURL) {
    Logger.log("ERROR: APIURL not found in Script Properties. Aborting.");
    return;
  }

  Logger.log("INFO: APIURL = " + APIURL);

  if (! KEYWORD) {
    Logger.log("INFO: KEYWORD not found in Script Properties. Will process each incoming email message.");
  }

  /////////////////////////////////////////////////////////////////
  // Create label, if it doesn't yet exist, to mark emails we've processed so we don't do it again
  const already_posted_label_name = "POSTedToStore";

  var already_posted_label = GmailApp.getUserLabelByName(already_posted_label_name);
  if (already_posted_label) {
  } else {
    already_posted_label = GmailApp.createLabel(already_posted_label_name);
  }

  const already_posted_label_id = already_posted_label.getId();

  /////////////////////////////////////////////////////////////////
  // Construct the search query
  var searchQuery = "newer_than:30d"
  searchQuery += " -label:" + already_posted_label_name;
  if (KEYWORD) {
    searchQuery += ' subject:"' + KEYWORD +'"';
  }

  Logger.log("INFO: searchQuery: " + searchQuery);

  /////////////////////////////////////////////////////////////////
  // Run the Gmail Api query to get the messages (message IDs)
  const url = 'https://www.googleapis.com/gmail/v1/users/me/messages?fields=messages%2Fid&q='+encodeURIComponent(searchQuery);
  const headers = {
    Authorization: 'Bearer ' + ScriptApp.getOAuthToken()
  };

  const params = {
    method: "GET",
    contentType: "application/json",
    headers: headers,
    muteHttpExceptions: false
  };

  var message_ids = [];

  const messages_check = UrlFetchApp.getRequest(url, params);
  const messages_response = UrlFetchApp.fetch(url, params);
  const messages_result_code = messages_response.getResponseCode();
  if (messages_result_code == '200') {  // OK
    const messages_content = JSON.parse(messages_response.getContentText());
    message_ids = messages_content.messages;
  } else if (messages_result_code == '204') {
    Logger.log("INFO: No messages found matching searchQuery");
    return;
  } else {
    Logger.log("ERROR: GMAIL API request failed " + messages_result_code);
    return;
  }

  /////////////////////////////////////////////////////////////////
  // Iterate over the parts in the message payload to find the
  // mime type we want
  function findPart(part, mimeType) {
    if (part.mimeType === mimeType && (part.body?.data || part.body?.attachmentId)) {
      return part;
    }
    if (part.parts) {
      for (const subPart of part.parts) {
        const found = findPart(subPart, mimeType);
        if (found) return found;
      }
    }
    return null;
  }

  /////////////////////////////////////////////////////////////////
  // Process each message
  for (var j = 0; j < message_ids.length; j++) {
    var message_id = message_ids[j].id;
    var message_obj = Gmail.Users.Messages.get('me', message_id);
  
    // Extract the body
    var email_body = '';
  
    if (message_obj.payload.body?.data) {
        email_body = Utilities.newBlob(message_obj.payload.body.data).getDataAsString();
    } else if (message_obj.payload.parts) {
      var preferred_part = findPart(message_obj.payload, 'text/html') || findPart(message_obj.payload, 'text/plain');
      if (preferred_part.body?.data) {
        email_body = Utilities.newBlob(preferred_part.body.data).getDataAsString();
      }
    }
    
    if (!email_body) {
      Logger.log("WARNING: Unable to extract message body. Possibly stored as an attachment?");
      email_body = "Unable to extract message body."
    }

    // Extract header info
    var email_headers = message_obj.payload.headers || [];
    var email_subject = "";
    var email_received = message_obj.internalDate;
    var email_sender = "";

    email_headers.forEach((email_header) => {
      if (email_header.name == "Subject") {
        email_subject = email_header.value;
      }
      else if (email_header.name == "Date") {
        email_received = parseMessageDate(email_header.value);
      }
      else if (email_header.name == "From") {
        email_sender = email_header.value;
      }
    });

    var message_subject_keyword_match = true; // default to true in case no KEYWORD was given
    if (KEYWORD) {
      message_subject_keyword_match = email_subject.toLowerCase().includes(KEYWORD.toLowerCase());
    }

    if (! message_subject_keyword_match) {
      Logger.log("INFO: Skipping (KEYWORD not found in subject): " + email_subject);
      continue;
    }
    
    /////////////////////////////////////////////////////////////////
    // Post this message to the webhook
    Logger.log("INFO: Subject: " + email_subject);
    Logger.log("INFO: Received: " + email_received);
    Logger.log("INFO: Body: " + email_body);

    var data = {
      email_subject: email_subject,
      email_body: email_body,
      email_received: email_received,
      email_sender: email_sender
    };

    var jsonPayload = JSON.stringify(data);

    var options = {
      method: 'post',
      headers: {
        Authorization: 'Basic ' + Utilities.base64Encode(APIUSER + ":" + APIPASS)
      },
      muteHttpExceptions: true,
      contentType: 'application/json',
      payload: jsonPayload
    }

    var post_response = UrlFetchApp.fetch(APIURL, options);
    var post_response_code = post_response.getResponseCode();
    var post_response_body = post_response.getContentText();
    if (post_response_code === 200) {
      // Label this thread so we don't process it again
      Logger.log("SUCCESS: Store processed webhook successfully");
      Gmail.Users.Messages.modify(
        { addLabelIds: [already_posted_label_id] },
        'me',
        message_id
      );
    } else {
      Logger.log("ERROR: Store failed to process webhook");
      Logger.log("   Response code: " + post_response_code);
      Logger.log("   Response body: " + post_response_body);
    }
  }
}