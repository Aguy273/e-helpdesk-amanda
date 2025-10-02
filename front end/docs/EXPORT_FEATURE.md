# Export Feature Documentation

## Overview

The eHelpdesk application includes a comprehensive export feature that allows administrators to export report data in CSV or Excel format. The export feature includes optional Google Drive integration for automatic image uploads.

## Features

### 1. Multiple Export Formats

- **CSV Format**: Comma-separated values, compatible with Excel, Google Sheets, and other spreadsheet applications
- **Excel Format**: Native Excel format with proper formatting

### 2. Advanced Filtering

Export data can be filtered by:

- **Status**: Filter by report status (Pending, In Progress, Resolved, etc.)
- **Date Range**: Export reports within a specific date range
- **User**: Filter by specific reporter/user
- **Search**: Text search across report titles and descriptions

### 3. Google Drive Integration

When enabled, the export feature can:

- Automatically upload report images to Google Drive
- Generate shareable links for each image
- Include both view links and direct download links in the export
- Organize uploads in dated folders

## Using the Export Feature

### Basic Export

1. Navigate to the Reports page
2. Click the "Export Reports" button
3. Select your desired format (CSV or Excel)
4. Click "Export"

### Filtered Export

1. Click "Export Reports"
2. Select your filters:
   - Choose a status from the dropdown
   - Select a specific user/reporter
   - Set date range using the date pickers
3. Select format
4. Click "Export"

### Export with Google Drive

1. Ensure Google Drive is configured (see GOOGLE_DRIVE_SETUP.md)
2. Click "Export Reports"
3. Check the "Upload gambar ke Google Drive" checkbox
4. Apply any desired filters
5. Select format
6. Click "Export"

The system will:
- Upload all report images to Google Drive
- Create a timestamped folder for organization
- Generate shareable links
- Include links in the exported file

## Exported Data Fields

The exported file includes the following columns:

| Column | Description |
|--------|-------------|
| Timestamp / Waktu | Report creation timestamp |
| ID Laporan | Unique report ID |
| Judul Laporan | Report title |
| Nama Pelapor | Reporter's name |
| Email Pelapor | Reporter's email |
| Role Pelapor | Reporter's role |
| Nomor HP/Whatsapp Pelapor | Reporter's phone number |
| Kota/Alamat | Reporter's address |
| Deskripsi Masalah | Problem description |
| Status | Current report status |
| Prioritas | Report priority (High/Medium/Low) |
| Kategori | Report category |
| Admin yang Mengerjakan | Assigned admin |
| Tanggal Dibuat | Creation date |
| Terakhir Update | Last update date |
| Total Response | Number of responses |
| Link Gambar | Image links (Google Drive or local paths) |

## Export Progress

The export modal shows real-time progress:

- **10%**: Export initiated
- **20-30%**: Fetching report data
- **60%**: Processing images (if Drive enabled)
- **80%**: Generating export file
- **100%**: Export complete

## API Endpoints

### Export with Google Drive

\`\`\`
GET /api/v1/reports/export/drive
\`\`\`

**Query Parameters:**
- `status` (optional): Filter by status
- `userId` (optional): Filter by user ID
- `dateFrom` (optional): Start date (ISO format)
- `dateTo` (optional): End date (ISO format)
- `search` (optional): Search query

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Successfully exported 50 reports with Google Drive links",
  "data": [...], // Array of reports with imageLinks
  "stats": {
    "totalReports": 50,
    "imagesUploaded": 120,
    "imagesFailed": 2,
    "driveFolderId": "1abc...",
    "driveFolderName": "Laporan_Export_2025-01-10_1234567890"
  }
}
\`\`\`

### Check Export Status

\`\`\`
GET /api/v1/reports/export/status
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "googleDriveEnabled": true,
    "message": "Google Drive is configured and ready"
  }
}
\`\`\`

## Technical Implementation

### Frontend Components

- **ExportReportsModal**: Main export UI component
- **useReportExport**: React hook for export logic
- **exportUtils**: Utility functions for CSV/Excel generation

### Backend Components

- **exportController**: Handles export requests and Drive uploads
- **exportRouter**: API routes for export endpoints
- **googleDriveUpload**: Google Drive integration utilities

### Data Flow

1. User initiates export from UI
2. Frontend calls appropriate service function
3. If Drive enabled:
   - Backend fetches reports from database
   - Images are uploaded to Google Drive
   - Drive links are attached to report data
4. Frontend receives data with Drive links
5. Export utility generates CSV/Excel file
6. File is downloaded to user's device

## Error Handling

The system handles various error scenarios:

- **Missing credentials**: Clear message about Drive configuration
- **File not found**: Skips missing images, continues export
- **Upload failures**: Marks failed uploads, continues with others
- **Network errors**: Displays user-friendly error messages
- **Permission errors**: Provides troubleshooting guidance

## Performance Considerations

- **Batch processing**: Images uploaded in sequence to avoid rate limits
- **Progress tracking**: Real-time feedback during long exports
- **Timeout handling**: Graceful handling of slow uploads
- **Memory management**: Streams used for large file operations

## Limitations

- Maximum 10,000 reports per export (configurable)
- Google Drive API rate limits apply
- Large exports may take several minutes
- Requires stable internet connection for Drive uploads

## Future Enhancements

Potential improvements:

- Scheduled automatic exports
- Email delivery of export files
- Custom column selection
- Multiple file format support (PDF, JSON)
- Batch export history
- Export templates
- Advanced analytics in exports

## Support

For issues or questions:

1. Check the troubleshooting section in GOOGLE_DRIVE_SETUP.md
2. Review application logs for error details
3. Verify environment variables are correctly set
4. Contact system administrator
