/**
 * script.js
 * Contains frontend logic for the IP Address Information Analyzer.
 * Useful for DCN projects demonstrating networking logic via JavaScript.
 */

document.addEventListener("DOMContentLoaded", () => {
    // Nav Navigation logic
    window.showSection = function(sectionId) {
        // Hide all sections
        document.querySelectorAll('.view-section').forEach(sec => {
            sec.classList.add('d-none');
            sec.classList.remove('active');
        });
        
        // Show target section
        const target = document.getElementById('section-' + sectionId);
        if (target) {
            target.classList.remove('d-none');
            target.classList.add('active');
            target.classList.add('animate-fade-in');
        }

        // Update Nav links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        const currentNav = document.getElementById('nav-' + sectionId);
        if (currentNav) {
            currentNav.classList.add('active');
        }
        
        // Collapse navbar on mobile after click
        const navbarCollapse = document.getElementById('navbarNav');
        if (navbarCollapse.classList.contains('show')) {
            const bsCollapse = new bootstrap.Collapse(navbarCollapse, { toggle: false });
            bsCollapse.hide();
        }
    };

    // --- IP Analyzer Logic ---
    const btnAnalyze = document.getElementById('btnAnalyze');
    const ipInput = document.getElementById('ipInput');
    const ipError = document.getElementById('ipError');
    const analyzeResults = document.getElementById('analyzeResults');
    const analyzeLoading = document.getElementById('analyzeLoading');

    btnAnalyze.addEventListener('click', analyzeIPHandler);
    ipInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') analyzeIPHandler();
    });

    function isValidIPv4(ip) {
        const regex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return regex.test(ip);
    }

    function isValidIPv6(ip) {
        const regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
        return regex.test(ip);
    }

    async function analyzeIPHandler() {
        const ip = ipInput.value.trim();
        
        if (!ip) {
            showError(ipError, "Please enter an IP address.");
            return;
        }

        const isV4 = isValidIPv4(ip);
        const isV6 = isValidIPv6(ip);

        if (!isV4 && !isV6) {
            showError(ipError, "Invalid IP format. Please enter a valid IPv4 or IPv6 address.");
            return;
        }

        // Hide errors, show loading
        ipError.classList.add('d-none');
        analyzeResults.classList.add('d-none');
        analyzeLoading.classList.remove('d-none');

        try {
            if (isV4) {
                analyzeIPv4(ip);
            } else {
                analyzeIPv6(ip);
            }
            
            // Try fetching geo data (External API)
            await fetchGeoIpData(ip);
            
            // Show results
            analyzeLoading.classList.add('d-none');
            analyzeResults.classList.remove('d-none');
            // Re-trigger animation
            analyzeResults.classList.remove('animate-fade-in');
            void analyzeResults.offsetWidth; // trigger reflow
            analyzeResults.classList.add('animate-fade-in');
            
        } catch (error) {
            console.error("Analysis Error:", error);
            analyzeLoading.classList.add('d-none');
            showError(ipError, "An error occurred during analysis.");
        }
    }

    function analyzeIPv4(ip) {
        document.getElementById('resVersion').textContent = "IPv4";
        
        const octets = ip.split('.').map(Number);
        const firstOctet = octets[0];
        
        // Binary calculation
        const binary = octets.map(num => num.toString(2).padStart(8, '0')).join('.');
        document.getElementById('resBinary').textContent = binary;

        // Class & Default Mask calculation
        let ipClass = "Unknown";
        let mask = "";
        let isPrivate = false;

        if (firstOctet >= 1 && firstOctet <= 126) {
            ipClass = "A";
            mask = "255.0.0.0";
            if (firstOctet === 10) isPrivate = true;
        } else if (firstOctet === 127) {
            ipClass = "Loopback (A)";
            mask = "255.0.0.0";
            isPrivate = true;
        } else if (firstOctet >= 128 && firstOctet <= 191) {
            ipClass = "B";
            mask = "255.255.0.0";
            if (firstOctet === 172 && octets[1] >= 16 && octets[1] <= 31) isPrivate = true;
        } else if (firstOctet >= 192 && firstOctet <= 223) {
            ipClass = "C";
            mask = "255.255.255.0";
            if (firstOctet === 192 && octets[1] === 168) isPrivate = true;
        } else if (firstOctet >= 224 && firstOctet <= 239) {
            ipClass = "D (Multicast)";
            mask = "N/A";
        } else if (firstOctet >= 240 && firstOctet <= 255) {
            ipClass = "E (Experimental)";
            mask = "N/A";
        }

        document.getElementById('resClass').textContent = ipClass;
        
        let typeText = isPrivate ? "Private (Internal)" : "Public (External)";
        if (firstOctet === 169 && octets[1] === 254) typeText = "APIPA / Link-Local";
        document.getElementById('resType').textContent = typeText;
        
        document.getElementById('resMask').textContent = mask;

        // Fast calculations based on default class for basic view
        if (ipClass === "A" || ipClass === "Loopback (A)") {
            document.getElementById('resNetwork').textContent = `${octets[0]}.0.0.0`;
            document.getElementById('resBroadcast').textContent = `${octets[0]}.255.255.255`;
            document.getElementById('resHosts').textContent = "16,777,214";
        } else if (ipClass === "B") {
            document.getElementById('resNetwork').textContent = `${octets[0]}.${octets[1]}.0.0`;
            document.getElementById('resBroadcast').textContent = `${octets[0]}.${octets[1]}.255.255`;
            document.getElementById('resHosts').textContent = "65,534";
        } else if (ipClass === "C") {
            document.getElementById('resNetwork').textContent = `${octets[0]}.${octets[1]}.${octets[2]}.0`;
            document.getElementById('resBroadcast').textContent = `${octets[0]}.${octets[1]}.${octets[2]}.255`;
            document.getElementById('resHosts').textContent = "254";
        } else {
            document.getElementById('resNetwork').textContent = "N/A";
            document.getElementById('resBroadcast').textContent = "N/A";
            document.getElementById('resHosts').textContent = "N/A";
        }
    }

    function analyzeIPv6(ip) {
        document.getElementById('resVersion').textContent = "IPv6";
        document.getElementById('resClass').textContent = "N/A (IPv6 doesn't use classes)";
        document.getElementById('resMask').textContent = "N/A";
        document.getElementById('resNetwork').textContent = "N/A";
        document.getElementById('resBroadcast').textContent = "N/A (Uses Multicast)";
        document.getElementById('resHosts').textContent = "Huge (2^64 typically per subnet)";
        
        // Basic type heuristics
        let type = "Public";
        if (ip.toLowerCase().startsWith('fc') || ip.toLowerCase().startsWith('fd')) type = "Unique Local (Private)";
        if (ip.toLowerCase().startsWith('fe80')) type = "Link-Local";
        if (ip === '::1') type = "Loopback";
        
        document.getElementById('resType').textContent = type;
        document.getElementById('resBinary').textContent = "Binary too long for standard display";
    }

    async function fetchGeoIpData(ip) {
        // Using IP-API Free tier (no auth required for small amounts)
        // If it fails or is a local IP, handle gracefully
        try {
            // For private IPs, don't ping external API
            if (document.getElementById('resType').textContent.includes("Private") || 
                document.getElementById('resType').textContent.includes("Loopback")) {
                document.getElementById('resCountry').textContent = "Local Network";
                document.getElementById('resCity').textContent = "-";
                document.getElementById('resISP').textContent = "Local";
                return;
            }

            const res = await fetch(`http://ip-api.com/json/${ip}`);
            const data = await res.json();
            
            if (data.status === "success") {
                document.getElementById('resCountry').textContent = data.country || "-";
                document.getElementById('resCity').textContent = `${data.city || ""}, ${data.regionName || "-"}`;
                document.getElementById('resISP').textContent = data.isp || data.org || "-";
            } else {
                document.getElementById('resCountry').textContent = "Unknown";
                document.getElementById('resCity').textContent = "Unknown";
                document.getElementById('resISP').textContent = "Unknown";
            }
        } catch (e) {
            console.log("Geo IP fetch failed, this might be due to CORS or adblocker.", e);
            document.getElementById('resCountry').textContent = "Unavailable";
            document.getElementById('resCity').textContent = "Unavailable";
            document.getElementById('resISP').textContent = "Unavailable";
        }
    }

    // --- Subnet Calculator Logic ---
    const btnCalculate = document.getElementById('btnCalculate');
    const subnetIpInput = document.getElementById('subnetIpInput');
    const cidrInput = document.getElementById('cidrInput');
    const subnetError = document.getElementById('subnetError');
    const subnetResults = document.getElementById('subnetResults');

    btnCalculate.addEventListener('click', calculateSubnet);
    
    function calculateSubnet() {
        const ipText = subnetIpInput.value.trim();
        const cidr = parseInt(cidrInput.value, 10);
        
        if (!isValidIPv4(ipText) || isNaN(cidr) || cidr < 1 || cidr > 32) {
            showError(subnetError, "Please enter a valid IPv4 address and CIDR prefix between 1 and 32.");
            return;
        }
        
        subnetError.classList.add('d-none');
        
        // Convert IP to 32 bit integer
        const octets = ipText.split('.').map(Number);
        const ipInt = (octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3];
        
        // Calculate Mask
        const maskInt = ~((1 << (32 - cidr)) - 1);
        const networkInt = ipInt & maskInt;
        let broadcastInt = networkInt | (~maskInt);
        
        if (cidr === 32) broadcastInt = networkInt;
        
        // Convert ints back to dotted decimal
        const intToIP = (int) => {
            return `${(int >>> 24) & 255}.${(int >>> 16) & 255}.${(int >>> 8) & 255}.${int & 255}`;
        };
        
        const maskStr = intToIP(maskInt);
        const wildcardStr = intToIP(~maskInt);
        const networkStr = intToIP(networkInt);
        const broadcastStr = intToIP(broadcastInt);
        
        let totalHostsInt = 0;
        let rangeStr = "";
        
        if (cidr === 32) {
            totalHostsInt = 1;
            rangeStr = networkStr;
        } else if (cidr === 31) {
            totalHostsInt = 2; // PtP links
            rangeStr = `${networkStr} - ${broadcastStr}`;
        } else {
            totalHostsInt = Math.pow(2, 32 - cidr) - 2;
            const firstHost = intToIP(networkInt + 1);
            const lastHost = intToIP(broadcastInt - 1);
            rangeStr = `${firstHost} - ${lastHost}`;
        }
        
        // Update DOM
        document.getElementById('calcMask').textContent = maskStr;
        document.getElementById('calcWildcard').textContent = wildcardStr;
        document.getElementById('calcNetwork').textContent = networkStr;
        document.getElementById('calcBroadcast').textContent = broadcastStr;
        document.getElementById('calcRange').textContent = rangeStr;
        document.getElementById('calcTotalHosts').textContent = totalHostsInt.toLocaleString();
        
        // Show result
        subnetResults.classList.remove('d-none');
        subnetResults.classList.remove('animate-fade-in');
        void subnetResults.offsetWidth; // reflow
        subnetResults.classList.add('animate-fade-in');
    }

    function showError(element, message) {
        element.textContent = message;
        element.classList.remove('d-none');
    }
});
