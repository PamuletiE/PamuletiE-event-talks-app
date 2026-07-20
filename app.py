import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        # Fetch the XML feed
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        xml_data = response.content
        
        # Parse XML
        root = ET.fromstring(xml_data)
        
        # Atom XML namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title_elem = entry.find('atom:title', ns)
            id_elem = entry.find('atom:id', ns)
            updated_elem = entry.find('atom:updated', ns)
            
            # Find the link tag (specifically alternate, or fallback)
            link_elem = entry.find("atom:link[@rel='alternate']", ns)
            if link_elem is None:
                link_elem = entry.find("atom:link", ns)
            
            content_elem = entry.find('atom:content', ns)
            
            title = title_elem.text if title_elem is not None else "No Date"
            entry_id = id_elem.text if id_elem is not None else ""
            updated = updated_elem.text if updated_elem is not None else ""
            link = link_elem.attrib.get('href') if link_elem is not None else ""
            content = content_elem.text if content_elem is not None else ""
            
            entries.append({
                'title': title,
                'id': entry_id,
                'updated': updated,
                'link': link,
                'content': content
            })
            
        return entries, None
    except Exception as e:
        return [], str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    entries, error = fetch_and_parse_feed()
    if error:
        return jsonify({'error': error, 'success': False}), 500
    return jsonify({'entries': entries, 'success': True})

if __name__ == '__main__':
    # Run Flask development server
    app.run(debug=True, port=5001)
