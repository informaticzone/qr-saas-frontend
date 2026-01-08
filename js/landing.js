// Landing Page JavaScript
const API_URL = 'https://web-production-156a.up.railway.app';

// Generate demo QR code
function generateDemo() {
    const urlInput = document.getElementById('demoUrl');
    const url = urlInput.value.trim();
    
    if (!url) {
        alert('Inserisci un URL valido');
        return;
    }
    
    // Validate URL
    try {
        new URL(url);
    } catch (e) {
        alert('URL non valido. Usa formato: https://example.com');
        return;
    }
    
    // Generate QR code
    const canvas = document.getElementById('demoCanvas');
    QRCode.toCanvas(canvas, url, {
        width: 300,
        margin: 2,
        color: {
            dark: '#000000',
            light: '#FFFFFF'
        }
    }, function (error) {
        if (error) {
            console.error(error);
            alert('Errore nella generazione del QR code');
            return;
        }
        
        // Show result
        document.getElementById('demoResult').style.display = 'block';
    });
}

// Download demo QR code
function downloadDemo() {
    const canvas = document.getElementById('demoCanvas');
    const link = document.createElement('a');
    link.download = 'qrcode.png';
    link.href = canvas.toDataURL();
    link.click();
}

// Handle Enter key in demo input
document.addEventListener('DOMContentLoaded', function() {
    const urlInput = document.getElementById('demoUrl');
    if (urlInput) {
        urlInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                generateDemo();
            }
        });
    }
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});
