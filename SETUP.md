# PandamusRex Email Webhook for WooCommerce

# First, setup this plugin on your site

1. Install and activate this plugin on your site

# Next, create a credential for the Gmail AppsScript

1. Log into your site's wp-admin using the account you'd like to be responsible for processing the webhook. This account should have the Administrator role.
2. Navigate to /wp-admin/profile.php and scroll down to the Application Passwords section.
3. In the New Application Password Name enter "Email Webhook for WooCommerce" (no quotes) and click on "Add Application Password"
4. Copy the password presented and save it and the username in a safe place like a password manager. You won't be able to retrieve it from wp-admin later.

# Next, add the credential to a new project in your Gmail AppsScript account

1. Log into https://script.google.com/home/ using the account that receives the emails you'd like your site to be notified about.
2. Click on the New project button
3. Click on Untitled Project (at the top of the screen) and give it a meaningful name like "Email Webhook for WooCommerce" (no quotes)
4. Click on the gear (Project Settings)
5. Scroll down to Script Properties
6. Click on Add script property
7. In the Property box type "APIUSER" (no quotes)
8. In the Value box type the username
9. Click on Add script property again
10. In the Property box type "APIPASS" (no quotes)
11. In the Value box paste the application password you obtained above
12. Click on Add script property again
13. In the Property box type "APIURL" (no quotes)
14. In the Value box paste https://YOURDOMAIN/wp-json/pandamusrex/v1/email-webhook/ (be sure to replace YOURDOMAIN with your domain first)
15. OPTIONAL - if you want to limit emails forwarded to the webhook, include a KEYWORD that must be in the title. To do so: Click on Add script property again, in the Property box type "KEYWORD" (no quotes) and in the Value box enter your keyword, e.g. "Zelle" (no quotes). The search is case insensitive.
16. Click on Save script properties

# Next, setup the app permissions

1. At the left, click Project Settings (looks like a gear).
2. Select the Show "appsscript.json" manifest file in editor checkbox.
3. At the left, click Editor code.
4. At the left, click the appsscript.json file.
5. Replace (or add) the oauthScopes array as shown below. Do not modify anything else.

```
{
  "timeZone": "America/Los_Angeles",
  "dependencies": {
  },
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "oauthScopes": [
    "https://www.googleapis.com/auth/gmail.labels",
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/script.external_request"
  ]
}
```

7. At the top, click Save.

# Add the Gmail API for your Gmail AppsScript

1. In the AppsScript project, click on the < > (Editor)
2. Look on the editor left-hand sidebar for Services and click +
3. Add the Gmail API (leave version as v1 and identifier as Gmail)

# Lastly, upload the AppScript to Google

1. In the AppsScript project, click on the < > (Editor)
2. Replace all the text with the contents of app-script.js (in this repo)
3. Save the file (click on the little disk on near the top of the script editor window)
4. Run the file
5. If you get an Authorization required dialog, click on Review permissions
6. If you get a "Google hasn't verified this app" click on Advanced and then "Go to Email Webhook for WooCommerce (unsafe)"
7. Review the permission request and grant it. The script should run on the most recent month's of emails the first time and then afterwards only run on new emails it hasn't seen before. It uses a label to mark messages it has seen (it does not change their read-unread status.)
8. Go to Triggers (looks like a little alarm clock)
9. Click on Create a new trigger
10. Accept all the defaults (myFunction, Head, Time-driven, Hour timer, Every hour, Notify me daily)
11. There is no need to do Deploy
