const fs = require('fs');
const path = require('path');

const adminDir = path.join(__dirname, 'src', 'admin');

function updateLoaders() {
    const files = fs.readdirSync(adminDir).filter(f => f.endsWith('.jsx') || f.endsWith('.js'));

    for (const file of files) {
        const filePath = path.join(adminDir, file);
        let content = fs.readFileSync(filePath, 'utf-8');

        // Skip if nothing to replace
        if (!content.includes('Loading') && !content.includes('Saving') && !content.includes('updating') && !content.includes('Creating')) {
            continue;
        }

        let changed = false;

        // Ensure LogoSpinner is imported
        if (!content.includes('import LogoSpinner')) {
            // Find the last import statment and add it after
            const lastImportIndex = content.lastIndexOf('import ');
            if (lastImportIndex !== -1) {
                const endOfLine = content.indexOf('\n', lastImportIndex);
                content = content.slice(0, endOfLine + 1) + 'import LogoSpinner from "../components/LogoSpinner";\n' + content.slice(endOfLine + 1);
                changed = true;
            }
        }

        // Rule 1: Replace <span style={s.spinner} /> Loading...
        // e.g. <span style={s.spinner} /> Loading all user investments...
        const spinnerRegex = /<span\s+style=\{s\.spinner\}\s*\/>\s*(Loading\s+[^<]+)/ig;
        if (spinnerRegex.test(content)) {
            content = content.replace(spinnerRegex, (match, p1) => {
                return `<LogoSpinner label="${p1.trim()}" />`;
            });
            changed = true;
        }

        // Rule 2: Replace ↺ {loading ? "Loading..." : "Refresh"}
        // e.g. ↺ {loading ? "Loading..." : "Refresh"}
        const btnRefreshRegex = /↺\s*\{(loading[A-Za-z0-9_]*)\s*\?\s*"Loading\.\.\."\s*:\s*"Refresh"\}/ig;
        if (btnRefreshRegex.test(content)) {
            content = content.replace(btnRefreshRegex, (match, p1) => {
                return `{${p1} ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "↺ Refresh"}`;
            });
            changed = true;
        }

        // Rule 3: Replace <div style={styles.info}>Loading...</div>
        // or s.info
        const divLoadingRegex = /<div\s+style=\{s(?:tyles)?\.info\}\s*>\s*Loading\.\.\.\s*<\/div>/ig;
        if (divLoadingRegex.test(content)) {
            content = content.replace(divLoadingRegex, '<div style={typeof styles !== "undefined" ? styles.info : s.info}><LogoSpinner label="Loading..." /></div>');
            changed = true;
        }

        // Rule 4: Inline loading/saving states in Buttons without icons
        // e.g. {editSaving ? "Saving..." : "Save"} -> {editSaving ? <LogoSpinner size="sm" inline={true} label="Saving..." /> : "Save"}
        const inlineStatesRegex = /\{(editSaving|addSaving|savingUpi|savingBank|saving|loading)\s*\?\s*"([^"]+\.\.\.)"\s*:\s*(("?[^"}]*"?))/g;
        if (inlineStatesRegex.test(content)) {
            // Wait this is risky if it matches something complex, but it looks precise.
            content = content.replace(inlineStatesRegex, (match, varName, loadingTxt, otherState) => {
                // If it's already a component string it might fail, but it's only looking for quotes
                return `{${varName} ? <LogoSpinner size="sm" inline={true} label="${loadingTxt}" /> : ${otherState}`;
            });
            changed = true;
        }

        // Rule 5: User search fallback usersLoading
        const usersSearchRegex = /\{usersLoading\s*&&\s*<div\s+style=\{s\.muted2\}\s*>\s*Searching\s+users\.\.\.\s*<\/div>\}/ig;
        if (usersSearchRegex.test(content)) {
            content = content.replace(usersSearchRegex, '{usersLoading && <div style={s.muted2}><LogoSpinner size="sm" label="Searching users..." /></div>}');
            changed = true;
        }

        if (changed) {
            fs.writeFileSync(filePath, content, 'utf-8');
            console.log(`Updated ${file}`);
        }
    }
}

updateLoaders();
