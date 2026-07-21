// Application State
let allUpdates = [];
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const updatesContainer = document.getElementById('updates-container');
const searchInput = document.getElementById('search-input');
const filterChips = document.querySelectorAll('.filter-chip');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const exportBtn = document.getElementById('export-btn');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');

// Stat Counters
const statTotal = document.getElementById('stat-total');
const statFeatures = document.getElementById('stat-features');
const statAnnouncements = document.getElementById('stat-announcements');
const statDeprecations = document.getElementById('stat-deprecations');

// Tweet Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const btnCloseModal = document.getElementById('close-modal');
const btnCancelTweet = document.getElementById('cancel-tweet');
const btnShareTweet = document.getElementById('share-tweet');

// Toast Elements
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // Initial theme check
    initTheme();

    // Initial fetch
    fetchReleases();

    // Setup events
    setupEventListeners();
    
    // Initial compile of static icons
    lucide.createIcons();
});

// Event Listeners setup
function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', () => {
        fetchReleases(true);
    });

    // Export CSV button
    exportBtn.addEventListener('click', exportToCSV);

    // Theme toggle button
    themeToggle.addEventListener('click', toggleTheme);

    // Search input (with small debounce/instant feedback)
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderCards();
    });

    // Filter Chips
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentFilter = chip.getAttribute('data-type');
            renderCards();
        });
    });

    // Modal close events
    btnCloseModal.addEventListener('click', hideTweetModal);
    btnCancelTweet.addEventListener('click', hideTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) hideTweetModal();
    });

    // Tweet textarea character counter listener
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Share Tweet
    btnShareTweet.addEventListener('click', shareOnX);
}

// Fetch Release Notes
async function fetchReleases(isManualRefresh = false) {
    // Set UI loading state
    setLoadingState(true);
    
    try {
        const response = await fetch('/api/releases');
        if (!response.ok) {
            throw new Error(`Failed to fetch: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.entries) {
            allUpdates = parseReleaseEntries(data.entries);
            updateDashboardStats();
            renderCards();
            
            if (isManualRefresh) {
                showToast('Release notes successfully refreshed!');
            }
        } else {
            throw new Error(data.error || 'Unknown error parsing feed.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showErrorState(error.message);
    } finally {
        setLoadingState(false);
    }
}

// Set Loading State with CSS animations
function setLoadingState(isLoading) {
    if (isLoading) {
        refreshBtn.disabled = true;
        refreshIcon.classList.add('spinner');
        
        // Show skeleton loading structure
        updatesContainer.innerHTML = `
            <div class="skeleton-card">
                <div class="skeleton-badge"></div>
                <div class="skeleton-text"></div>
                <div class="skeleton-text medium"></div>
                <div class="skeleton-text short"></div>
            </div>
            <div class="skeleton-card">
                <div class="skeleton-badge"></div>
                <div class="skeleton-text"></div>
                <div class="skeleton-text medium"></div>
            </div>
            <div class="skeleton-card">
                <div class="skeleton-badge"></div>
                <div class="skeleton-text"></div>
                <div class="skeleton-text short"></div>
            </div>
        `;
    } else {
        refreshBtn.disabled = false;
        refreshIcon.classList.remove('spinner');
    }
}

// Parse feed entries by splitting updates under <h3> tags
function parseReleaseEntries(entries) {
    const parsedUpdates = [];
    
    entries.forEach(entry => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = entry.content;
        
        let currentUpdate = null;
        const children = Array.from(tempDiv.childNodes);
        
        children.forEach(node => {
            // If it's a heading (like <h3>Feature</h3>)
            if (node.nodeType === Node.ELEMENT_NODE && node.tagName.toLowerCase() === 'h3') {
                if (currentUpdate) {
                    parsedUpdates.push(currentUpdate);
                }
                
                const typeText = node.textContent.trim();
                let type = 'other';
                const lowerType = typeText.toLowerCase();
                
                if (lowerType.includes('feature')) type = 'feature';
                else if (lowerType.includes('announcement')) type = 'announcement';
                else if (lowerType.includes('deprecation')) type = 'deprecation';
                
                currentUpdate = {
                    id: entry.id + '_' + parsedUpdates.length,
                    date: entry.title,
                    typeText: typeText,
                    type: type,
                    htmlContent: '',
                    textContent: '',
                    link: entry.link
                };
            } else {
                // Content node: accumulate inside the currentUpdate
                if (!currentUpdate) {
                    // Fallback in case content starts before any <h3>
                    currentUpdate = {
                        id: entry.id + '_' + parsedUpdates.length,
                        date: entry.title,
                        typeText: 'Update',
                        type: 'other',
                        htmlContent: '',
                        textContent: '',
                        link: entry.link
                    };
                }
                
                if (node.nodeType === Node.ELEMENT_NODE) {
                    currentUpdate.htmlContent += node.outerHTML;
                    currentUpdate.textContent += node.textContent + ' ';
                } else if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                    currentUpdate.htmlContent += node.textContent;
                    currentUpdate.textContent += node.textContent + ' ';
                }
            }
        });
        
        // Push final update for this entry
        if (currentUpdate) {
            parsedUpdates.push(currentUpdate);
        }
    });
    
    // Clean whitespaces in textContent
    parsedUpdates.forEach(up => {
        up.textContent = up.textContent.replace(/\s+/g, ' ').trim();
    });
    
    return parsedUpdates;
}

// Update counts on Dashboard
function updateDashboardStats() {
    statTotal.textContent = allUpdates.length;
    statFeatures.textContent = allUpdates.filter(u => u.type === 'feature').length;
    statAnnouncements.textContent = allUpdates.filter(u => u.type === 'announcement').length;
    statDeprecations.textContent = allUpdates.filter(u => u.type === 'deprecation').length;
}

// Render cards timeline based on filter and search query
function renderCards() {
    updatesContainer.innerHTML = '';
    
    // Filter updates
    const filtered = allUpdates.filter(update => {
        // Filter by category
        if (currentFilter !== 'all' && update.type !== currentFilter) {
            return false;
        }
        
        // Filter by search query
        if (searchQuery) {
            const inDate = update.date.toLowerCase().includes(searchQuery);
            const inType = update.typeText.toLowerCase().includes(searchQuery);
            const inContent = update.textContent.toLowerCase().includes(searchQuery);
            return inDate || inType || inContent;
        }
        
        return true;
    });
    
    if (filtered.length === 0) {
        updatesContainer.innerHTML = `
            <div class="empty-state">
                <i data-lucide="info" class="empty-state-icon" size="48"></i>
                <h4 class="empty-state-title">No release notes found</h4>
                <p>Try adjustments to your search queries or category filters.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    // Render the cards
    filtered.forEach(update => {
        const card = document.createElement('div');
        card.className = `update-card ${update.type}`;
        
        // Pick appropriate icon based on category type
        let iconName = 'sparkles';
        if (update.type === 'announcement') iconName = 'megaphone';
        else if (update.type === 'deprecation') iconName = 'alert-triangle';
        else if (update.type === 'other') iconName = 'info';
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-meta">
                    <span class="type-badge ${update.type}">
                        <i data-lucide="${iconName}" size="12"></i>
                        ${update.typeText}
                    </span>
                    <span class="date-text">
                        <i data-lucide="calendar" size="14"></i>
                        ${update.date}
                    </span>
                </div>
            </div>
            <div class="card-body">
                ${update.htmlContent}
            </div>
            <div class="card-actions">
                <button class="btn btn-card-action btn-copy" onclick="copyUpdateToClipboard('${update.id}')">
                    <i data-lucide="copy" size="14"></i>
                    <span>Copy Text</span>
                </button>
                <a href="${update.link}" target="_blank" class="btn btn-card-action">
                    <i data-lucide="external-link" size="14"></i>
                    <span>Read Docs</span>
                </a>
                <button class="btn btn-card-action btn-tweet" onclick="openTweetComposer('${update.id}')">
                    <i data-lucide="twitter" size="14"></i>
                    <span>Tweet</span>
                </button>
            </div>
        `;
        updatesContainer.appendChild(card);
    });
    
    // Render new lucide icons
    lucide.createIcons();
}

// Show Error state UI
function showErrorState(message) {
    updatesContainer.innerHTML = `
        <div class="empty-state" style="border-color: var(--accent-red);">
            <i data-lucide="alert-octagon" class="empty-state-icon" style="color: var(--accent-red);" size="48"></i>
            <h4 class="empty-state-title" style="color: var(--accent-red);">Failed to retrieve updates</h4>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="fetchReleases()">Try Again</button>
        </div>
    `;
    lucide.createIcons();
}

// Copy Action
window.copyUpdateToClipboard = function(updateId) {
    const update = allUpdates.find(u => u.id === updateId);
    if (!update) return;
    
    const plainText = `[BigQuery Release - ${update.date}] (${update.typeText})\n${update.textContent}\nDocs: ${update.link}`;
    
    navigator.clipboard.writeText(plainText).then(() => {
        showToast('Update details copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy text:', err);
    });
}

// Tweet Modal logic
window.openTweetComposer = function(updateId) {
    const update = allUpdates.find(u => u.id === updateId);
    if (!update) return;
    
    // Prepare standard tweet content
    const tweetText = composeDefaultTweet(update);
    
    tweetTextarea.value = tweetText;
    updateCharCounter();
    
    tweetModal.classList.add('active');
    tweetTextarea.focus();
}

function hideTweetModal() {
    tweetModal.classList.remove('active');
}

// Compose default tweet text within constraints
function composeDefaultTweet(update) {
    const headerStr = `📢 BigQuery update (${update.date}): [${update.typeText.toUpperCase()}]\n\n`;
    const linkStr = `\n\nDocs: ${update.link}\n#BigQuery #GoogleCloud`;
    
    // Max capacity for body content (total 280 chars)
    const allowedBodyChars = 280 - (headerStr.length + linkStr.length);
    
    let bodyStr = update.textContent;
    if (bodyStr.length > allowedBodyChars) {
        bodyStr = bodyStr.substring(0, allowedBodyChars - 4) + '...';
    }
    
    return headerStr + bodyStr + linkStr;
}

// Live character counter updates
function updateCharCounter() {
    const textLength = tweetTextarea.value.length;
    const remaining = 280 - textLength;
    
    charCounter.textContent = remaining;
    
    // Color indicators based on remaining text capacity
    charCounter.className = 'char-counter';
    if (remaining < 0) {
        charCounter.classList.add('danger');
        btnShareTweet.disabled = true;
    } else {
        btnShareTweet.disabled = false;
        if (remaining <= 20) {
            charCounter.classList.add('warning');
        }
    }
}

// Open Web Share Intent
function shareOnX() {
    const text = tweetTextarea.value;
    const encodedText = encodeURIComponent(text);
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
    
    // Open in separate window
    window.open(twitterUrl, '_blank', 'width=550,height=420');
    hideTweetModal();
}

// Display Toast notifications
function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('active');
    
    // Disappear after 3 seconds
    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

// Export to CSV helper
function exportToCSV() {
    if (allUpdates.length === 0) {
        showToast('No updates to export.');
        return;
    }
    
    // Filter updates using current active filters
    const filtered = allUpdates.filter(update => {
        if (currentFilter !== 'all' && update.type !== currentFilter) {
            return false;
        }
        
        if (searchQuery) {
            const inDate = update.date.toLowerCase().includes(searchQuery);
            const inType = update.typeText.toLowerCase().includes(searchQuery);
            const inContent = update.textContent.toLowerCase().includes(searchQuery);
            return inDate || inType || inContent;
        }
        
        return true;
    });
    
    if (filtered.length === 0) {
        showToast('No updates match your filters.');
        return;
    }
    
    // Escaping utility for CSV format compatibility
    const escapeCSV = (text) => {
        if (text === null || text === undefined) return '';
        const stringVal = String(text);
        return `"${stringVal.replace(/"/g, '""')}"`;
    };
    
    const headers = ['Date', 'Type', 'Content', 'Doc Link'];
    const rows = [headers];
    
    filtered.forEach(up => {
        rows.push([
            escapeCSV(up.date),
            escapeCSV(up.typeText),
            escapeCSV(up.textContent),
            escapeCSV(up.link)
        ]);
    });
    
    const csvContent = rows.map(r => r.join(',')).join('\n');
    
    // Create download trigger
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    let filename = 'bigquery-release-notes';
    if (currentFilter !== 'all') filename += `-${currentFilter}`;
    if (searchQuery) filename += `-${searchQuery.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
    filename += '.csv';
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`Exported ${filtered.length} updates to CSV!`);
}

// Theme initialization
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        themeIcon.setAttribute('data-lucide', 'moon');
    } else {
        document.body.classList.remove('light-mode');
        themeIcon.setAttribute('data-lucide', 'sun');
    }
}

// Toggle between light and dark theme
function toggleTheme() {
    if (document.body.classList.contains('light-mode')) {
        document.body.classList.remove('light-mode');
        localStorage.setItem('theme', 'dark');
        themeIcon.setAttribute('data-lucide', 'sun');
        showToast('Switched to Dark Mode');
    } else {
        document.body.classList.add('light-mode');
        localStorage.setItem('theme', 'light');
        themeIcon.setAttribute('data-lucide', 'moon');
        showToast('Switched to Light Mode');
    }
    // Refresh SVG icons
    lucide.createIcons();
}
