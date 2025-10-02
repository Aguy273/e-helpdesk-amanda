# Google Drive Integration Setup Guide

This guide will help you set up Google Drive integration for the eHelpdesk application to enable automatic image uploads during report exports.

## Prerequisites

- A Google Cloud Platform (GCP) account
- Access to Google Cloud Console
- Admin access to your eHelpdesk application

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top
3. Click "New Project"
4. Enter a project name (e.g., "eHelpdesk Drive Integration")
5. Click "Create"

## Step 2: Enable Google Drive API

1. In your project, go to "APIs & Services" > "Library"
2. Search for "Google Drive API"
3. Click on "Google Drive API"
4. Click "Enable"

## Step 3: Create a Service Account

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "Service Account"
3. Enter a service account name (e.g., "ehelpdesk-drive-uploader")
4. Add a description (optional)
5. Click "Create and Continue"
6. For role, select "Basic" > "Editor" (or create a custom role with Drive permissions)
7. Click "Continue" and then "Done"

## Step 4: Generate Service Account Key

1. In the "Credentials" page, find your service account
2. Click on the service account email
3. Go to the "Keys" tab
4. Click "Add Key" > "Create new key"
5. Select "JSON" format
6. Click "Create"
7. A JSON file will be downloaded - **keep this file secure!**

## Step 5: Extract Credentials from JSON

Open the downloaded JSON file. You'll need two values:

\`\`\`json
{
  "client_email": "ehelpdesk-drive-uploader@your-project.iam.gserviceaccount.com",
  "private_key": "-----BEGIN PRIVATE KEY-----\nYour_Private_Key_Here\n-----END PRIVATE KEY-----\n"
}
\`\`\`

## Step 6: Add Environment Variables

Add these environment variables to your application:

### For Development (.env file)

\`\`\`env
GOOGLE_DRIVE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_DRIVE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour_Private_Key_Here\n-----END PRIVATE KEY-----\n"
\`\`\`

### For Production (Vercel/Hosting Platform)

1. Go to your hosting platform's environment variables settings
2. Add `GOOGLE_DRIVE_CLIENT_EMAIL` with the client_email value
3. Add `GOOGLE_DRIVE_PRIVATE_KEY` with the private_key value (including the quotes and newlines)

**Important:** When adding the private key, make sure to:
- Keep the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` markers
- Preserve the `\n` characters (they represent newlines)
- Wrap the entire key in quotes

## Step 7: (Optional) Create a Shared Drive Folder

If you want all uploads to go to a specific folder:

1. Create a folder in Google Drive
2. Right-click the folder and select "Share"
3. Add the service account email (from Step 5) with "Editor" permissions
4. Copy the folder ID from the URL (the part after `/folders/`)
5. You can use this folder ID in your application code

## Step 8: Test the Integration

1. Restart your application to load the new environment variables
2. Go to the Reports page
3. Click "Export Reports"
4. Check the "Upload gambar ke Google Drive" option
5. Export the reports
6. Check your Google Drive for the uploaded images

## Troubleshooting

### "Google Drive is not configured" error

- Verify that both environment variables are set correctly
- Check that there are no extra spaces or quotes in the values
- Restart your application after adding the variables

### "Permission denied" errors

- Ensure the service account has the correct permissions
- If using a specific folder, make sure the service account has access to it

### "Invalid credentials" errors

- Verify the private key is correctly formatted with `\n` characters
- Make sure the entire key including BEGIN and END markers is included
- Check that the client_email matches your service account

### Images not uploading

- Check that the image files exist in the uploads directory
- Verify file permissions allow reading the images
- Check application logs for specific error messages

## Security Best Practices

1. **Never commit credentials to version control**
   - Add `.env` to `.gitignore`
   - Use environment variables for all sensitive data

2. **Limit service account permissions**
   - Only grant necessary Drive permissions
   - Consider using a custom role with minimal permissions

3. **Rotate keys regularly**
   - Create new service account keys periodically
   - Delete old keys after rotation

4. **Monitor usage**
   - Check Google Cloud Console for API usage
   - Set up alerts for unusual activity

## Additional Resources

- [Google Drive API Documentation](https://developers.google.com/drive/api/v3/about-sdk)
- [Service Account Authentication](https://cloud.google.com/iam/docs/service-accounts)
- [Google Cloud Console](https://console.cloud.google.com/)
