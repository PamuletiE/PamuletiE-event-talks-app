# BigQuery Release Notes Explorer

An interactive web application built with a **Python Flask** backend and a responsive, high-fidelity **Vanilla HTML/CSS/JS** frontend. It fetches, parses, and formats Google Cloud BigQuery release notes, providing real-time search, category filtering, metrics tracking, and an interactive Tweet composer.

---

## Features

- **CORS Proxy Backend**: Dynamically fetches the official Google BigQuery XML feed without browser CORS issues.
- **Granular Update Slicing**: Splits combined daily release logs into separate cards (Features, Announcements, Deprecations, etc.) using client-side element parsing.
- **Dynamic Stats Dashboard**: Evaluates totals and categories in real-time as release notes are fetched.
- **Search & Filters**: Instantly find updates by keyword or filter them by release category badges.
- **Custom Tweet Composer**: Reviews, customizes, and shares updates to X (Twitter). The app automatically clips descriptions to ensure the post stays within the 280-character limit.
- **One-Click Clipboard Copying**: Copies clean, pre-formatted update text with toast feedback.

---

## File Structure

```text
bq-release-notes/
├── static/
│   ├── css/
│   │   └── style.css      # Custom dark theme & glassmorphic styles
│   └── js/
│       └── main.js        # Timeline logic, filters, and sharing scripts
├── templates/
│   └── index.html         # Single-page dashboard application skeleton
├── app.py                 # Flask server & Atom XML feed parser
├── requirements.txt       # Python dependency definitions (Flask & requests)
└── .gitignore             # Configured git exclusions (venv/, __pycache__/, etc.)
```

---

## Getting Started

### Prerequisites
- Python 3.8 or higher installed on your machine.
- Git.

### Installation

1. **Clone or Navigate to the Directory**:
   ```bash
   cd bq-release-notes
   ```

2. **Set up the Virtual Environment**:
   ```bash
   python3 -m venv venv
   ```

3. **Activate the Virtual Environment**:
   - On macOS/Linux:
     ```bash
     source venv/bin/activate
     ```
   - On Windows:
     ```bash
     .\venv\Scripts\activate
     ```

4. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

---

## Running the Application

1. **Start the Flask Server**:
   ```bash
   python3 app.py
   ```
2. **Access the Dashboard**:
   Open your browser and navigate to [http://127.0.0.1:5001](http://127.0.0.1:5001).

---

## Technologies Used

- **Backend**: Python 3, Flask, XML ElementTree, Requests
- **Frontend**: Vanilla HTML5, CSS3 Custom Properties, ES6 Javascript
- **Icons**: Lucide Icons CDN
- **Fonts**: Google Fonts (Plus Jakarta Sans, JetBrains Mono)
