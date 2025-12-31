// WebSocket connection manager for ComputerCraft: Tweaked

let websocket = null;
let isConnected = false;

// DOM Elements
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const connectBtn = document.getElementById('connectBtn');
const wsUrlInput = document.getElementById('wsUrl');
const dataGrid = document.getElementById('dataGrid');
const logContainer = document.getElementById('logContainer');
const rawDataEl = document.getElementById('rawData');

/**
 * Escape HTML to prevent XSS attacks
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Get current timestamp in HH:MM:SS format
 */
function getTimestamp() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour12: false });
}

/**
 * Add a log entry to the event log
 * @param {string} message - The message to log
 * @param {string} type - Log type: 'info', 'error', or 'data'
 */
function addLog(message, type = 'info') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    
    const timestamp = document.createElement('span');
    timestamp.className = 'timestamp';
    timestamp.textContent = `[${getTimestamp()}]`;
    
    entry.appendChild(timestamp);
    entry.appendChild(document.createTextNode(' ' + message));
    logContainer.appendChild(entry);
    logContainer.scrollTop = logContainer.scrollHeight;

    // Keep only last 100 entries
    while (logContainer.children.length > 100) {
        logContainer.removeChild(logContainer.firstChild);
    }
}

/**
 * Update the connection status indicator
 * @param {boolean} connected - Whether connected or not
 */
function updateStatus(connected) {
    isConnected = connected;

    if (connected) {
        statusDot.classList.add('connected');
        statusText.textContent = 'Connected';
        connectBtn.textContent = 'Disconnect';
        connectBtn.classList.add('disconnect');
    } else {
        statusDot.classList.remove('connected');
        statusText.textContent = 'Disconnected';
        connectBtn.textContent = 'Connect';
        connectBtn.classList.remove('disconnect');
    }
}

/**
 * Convert camelCase or snake_case key to Title Case
 * @param {string} key - The key to format
 * @returns {string} Formatted key
 */
function formatKey(key) {
    return key
        .replace(/_/g, ' ')
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .trim();
}

/**
 * Create a data card element safely (no innerHTML)
 * @param {string} title - Card title
 * @param {string} value - Card value
 * @returns {HTMLElement} Card element
 */
function createDataCard(title, value) {
    const card = document.createElement('div');
    card.className = 'data-card';
    
    const h3 = document.createElement('h3');
    h3.textContent = title;
    
    const valueDiv = document.createElement('div');
    valueDiv.className = 'value';
    valueDiv.textContent = value;
    
    card.appendChild(h3);
    card.appendChild(valueDiv);
    
    return card;
}

/**
 * Update the data grid with received data
 * @param {*} data - Data received from WebSocket
 */
function updateDataGrid(data) {
    dataGrid.innerHTML = '';

    if (typeof data === 'object' && data !== null) {
        for (const [key, value] of Object.entries(data)) {
            let displayValue = value;

            // Handle different value types
            if (typeof value === 'object') {
                displayValue = JSON.stringify(value, null, 2);
            } else if (typeof value === 'boolean') {
                displayValue = value ? '✅ Yes' : '❌ No';
            } else if (typeof value === 'number') {
                displayValue = value.toLocaleString();
            } else {
                displayValue = String(value);
            }

            const card = createDataCard(formatKey(key), displayValue);
            dataGrid.appendChild(card);
        }
    } else {
        const card = createDataCard('Value', String(data));
        dataGrid.appendChild(card);
    }
}

/**
 * Update the raw data display
 * @param {*} data - Data to display
 */
function updateRawData(data) {
    rawDataEl.textContent = JSON.stringify(data, null, 2);
}

/**
 * Toggle WebSocket connection
 */
function toggleConnection() {
    if (isConnected) {
        disconnect();
    } else {
        connect();
    }
}

/**
 * Connect to WebSocket server
 */
function connect() {
    const url = wsUrlInput.value.trim();
    
    if (!url) {
        addLog('Please enter a WebSocket URL', 'error');
        return;
    }

    addLog(`Connecting to ${url}...`, 'info');

    try {
        websocket = new WebSocket(url);

        websocket.onopen = () => {
            updateStatus(true);
            addLog('Connection established!', 'info');
        };

        websocket.onmessage = (event) => {
            addLog('Data received', 'data');
            
            try {
                const data = JSON.parse(event.data);
                updateDataGrid(data);
                updateRawData(data);
            } catch (e) {
                // If not JSON, display as string
                updateDataGrid({ message: event.data });
                updateRawData(event.data);
            }
        };

        websocket.onerror = (error) => {
            addLog('WebSocket error occurred', 'error');
            console.error('WebSocket error:', error);
        };

        websocket.onclose = (event) => {
            updateStatus(false);
            addLog(`Connection closed (code: ${event.code})`, 'info');
        };

    } catch (error) {
        addLog(`Failed to connect: ${error.message}`, 'error');
    }
}

/**
 * Disconnect from WebSocket server
 */
function disconnect() {
    if (websocket) {
        websocket.close();
        websocket = null;
        addLog('Disconnected by user', 'info');
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    addLog('Page loaded. Enter WebSocket URL and click Connect.', 'info');
    
    // Attach event listener to connect button
    connectBtn.addEventListener('click', toggleConnection);
    
    // Allow pressing Enter in the URL input to connect
    wsUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            toggleConnection();
        }
    });
});
