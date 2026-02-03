const fs = require('fs');

try {
    const content = fs.readFileSync('lint_output.json', 'utf8');
    // Remove BOM if present
    const jsonContent = content.replace(/^\uFEFF/, '');
    const results = JSON.parse(jsonContent);

    results.forEach(result => {
        // Filter for errors that might cause build failures (resolution, missing modules)
        const resolutionErrors = result.messages.filter(m =>
            m.severity === 2 && (
                m.message.toLowerCase().includes('resolve') ||
                m.message.toLowerCase().includes('module') ||
                m.message.toLowerCase().includes('found') ||
                m.ruleId === 'import/no-unresolved' ||
                m.message.includes('createReport') // check for specific functions mentioned in logs
            )
        );

        if (resolutionErrors.length > 0) {
            console.log(`\nFile: ${result.filePath}`);
            resolutionErrors.forEach(e => {
                console.log(`  Line ${e.line}: ${e.message} (${e.ruleId})`);
            });
        }
    });
} catch (e) {
    console.error("Error parsing JSON:", e);
}
