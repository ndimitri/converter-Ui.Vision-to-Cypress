// ==========================================
// UI.VISION → CYPRESS CONVERTER
// ==========================================
//
// Convertisseur de tests UI.Vision vers Cypress
//
// FONCTIONNALITÉS:
// ✓ 50+ commandes UI.Vision supportées
// ✓ Gestion des variables ${variable}
// ✓ Conversion XPath basique vers CSS
// ✓ Suggestion du plugin cypress-xpath pour XPath complexes
// ✓ Architecture modulaire maintenable
// ✓ Validation des sélecteurs
//
// COMMANDES SUPPORTÉES:
// - Navigation: open, refresh, goBack, goForward
// - Clics: click, clickAndWait, clickAt, doubleClick, rightClick
// - Cases: check, uncheck
// - Saisie: type, sendKeys, clear
// - Sélection: select, submit
// - Souris: mouseOver, mouseOut, focus, blur
// - Attente: pause, waitForElementVisible, waitForText
// - Assertions: assertText, assertTitle, assertValue, assertChecked, etc.
// - Vérifications: verifyText, verifyTitle, verifyValue, etc.
// - Dialogues: answerOnNextPrompt, acceptAlert, dismissConfirmation
// - Variables: store, storeText, storeValue, storeTitle, echo
// - Scripts: runScript, executeScript, executeAsyncScript
// - Frames: selectFrame, selectIFrame
// - Scroll: scrollIntoView
//
// MAINTENABILITÉ:
// - Ajoutez de nouvelles commandes dans COMMAND_CONVERTERS
// - Chaque commande est une fonction séparée
// - Factorisation via handleVariables() et getSelector()
// ==========================================

// Fonction principale de conversion
function convert() {
    const input = document.getElementById('inputJson').value.trim();
    const errorAlert = document.getElementById('errorAlert');
    const successAlert = document.getElementById('successAlert');
    
    // Réinitialiser les alertes
    errorAlert.classList.remove('show');
    successAlert.classList.remove('show');

    if (!input) {
        showError('Veuillez coller un JSON UI.Vision valide');
        return;
    }

    try {
        const jsonData = JSON.parse(input);
        
        if (!jsonData.Commands || !Array.isArray(jsonData.Commands)) {
            showError('Format JSON invalide : le champ "Commands" est requis');
            return;
        }

        const cypressCode = convertToCypress(jsonData);
        document.getElementById('outputCypress').value = cypressCode;
        
        // Activer les boutons
        document.getElementById('copyBtn').disabled = false;
        document.getElementById('downloadBtn').disabled = false;

        // Mettre à jour les stats
        updateStats(jsonData.Commands.length, cypressCode.split('\n').length);

        showSuccess(`✓ Conversion réussie ! ${jsonData.Commands.length} commande(s) convertie(s)`);
        
    } catch (error) {
        showError('Erreur de parsing JSON : ' + error.message);
    }
}

// Fonction de conversion UI.Vision → Cypress
function convertToCypress(jsonData) {
    const testName = jsonData.Name || 'test';
    const commands = jsonData.Commands;
    
    // Grouper les commandes par session (détection des "open" pour créer plusieurs tests)
    const testSessions = [];
    let currentSession = [];
    
    commands.forEach(cmd => {
        if (cmd.Command === 'open' && currentSession.length > 0) {
            testSessions.push(currentSession);
            currentSession = [];
        }
        currentSession.push(cmd);
    });
    
    if (currentSession.length > 0) {
        testSessions.push(currentSession);
    }

    // Générer le code Cypress
    let cypressCode = `describe('${testName}', () => {\n`;
    
    testSessions.forEach((session, index) => {
        const testTitle = generateTestTitle(session, index);
        cypressCode += `  it('${testTitle}', () => {\n`;
        
        session.forEach(cmd => {
            const cypressCommand = convertCommand(cmd);
            if (cypressCommand) {
                cypressCode += `    ${cypressCommand}\n`;
            }
        });
        
        cypressCode += `  });\n\n`;
    });
    
    cypressCode += `});\n`;
    
    return cypressCode;
}

// Générer un titre de test intelligent
function generateTestTitle(commands, index) {
    const openCmd = commands.find(cmd => cmd.Command === 'open');
    if (openCmd) {
        try {
            const url = new URL(openCmd.Target);
            const domain = url.hostname.replace('www.', '');
            return `Test sur ${domain}`;
        } catch {
            return `Test ${index + 1}`;
        }
    }
    return `Test ${index + 1}`;
}

// ==========================================
// GESTION DES VARIABLES UI.VISION
// ==========================================

function handleVariables(value) {
    if (!value) return '';

    // Remplacer ${variable} par une syntaxe compatible Cypress
    // Note: les variables doivent être définies via 'store' avant utilisation
    return value.replace(/\$\{(\w+)}/g, (match, varName) => {
        return `\${${varName}}`; // Garder la syntaxe pour template literals
    });
}

// ==========================================
// DÉTECTION INTELLIGENTE DU .first()
// ==========================================

function needsFirstSelector(target, selectorType) {
    // Si c'est un ID ou un name = unique, pas besoin de .first()
    if (selectorType === 'id' || selectorType === 'name') {
        return false;
    }

    // Si c'est un linkText = peut être multiple
    if (selectorType === 'linkText') {
        return false; // Laisser l'utilisateur décider
    }

    // Si c'est un CSS = peut être multiple si sélecteur générique
    if (selectorType === 'css') {
        const genericSelectors = ['div', 'span', 'button', 'input', 'a', 'li', 'tr', 'td'];
        return genericSelectors.some(
            sel => target && target.toLowerCase().startsWith(sel));
    }

    // XPath = généralement peut matcher plusieurs
    return selectorType === 'xpath';


}

// ==========================================
// CONVERSION XPATH BASIQUE
// ==========================================

function tryConvertXpathToCss(xpath) {
    // Conversions XPath simples vers CSS
    const conversions = [
        // //div[@id='myId'] → #myId (guillemets simples)
        {
            pattern: /^\/\/\w+\[@id='([^']+)']$/,
            converter: (match) => `#${match[1]}`
        },
        // //div[@id="myId"] → #myId (guillemets doubles)
        {
            pattern: /^\/\/\w+\[@id="([^"]+)"]$/,
            converter: (match) => `#${match[1]}`
        },
        // //div[@class='myClass'] → .myClass (guillemets simples)
        {
            pattern: /^\/\/\w+\[@class='([^']+)']$/,
            converter: (match) => `.${match[1]}`
        },
        // //div[@class="myClass"] → .myClass (guillemets doubles)
        {
            pattern: /^\/\/\w+\[@class="([^"]+)"]$/,
            converter: (match) => `.${match[1]}`
        },
        // //input[@name='myName'] → input[name='myName'] (guillemets simples)
        {
            pattern: /^\/\/(\w+)\[@name='([^']+)']$/,
            converter: (match) => `${match[1]}[name='${match[2]}']`
        },
        // //input[@name="myName"] → input[name="myName"] (guillemets doubles)
        {
            pattern: /^\/\/(\w+)\[@name="([^"]+)"]$/,
            converter: (match) => `${match[1]}[name='${match[2]}']`
        },
        // //button[text()='Click Me'] → button:contains('Click Me')
        {
            pattern: /^\/\/(\w+)\[text\(\)='([^']+)']$/,
            converter: (match) => `${match[1]}:contains('${match[2]}')`
        },
        // //button[@type='submit'] → button[type='submit']
        {
            pattern: /^\/\/(\w+)\[@([^=]+)='([^']+)']$/,
            converter: (match) => `${match[1]}[${match[2]}='${match[3]}']`
        },
        // //a[@href='#id'] → a[href='#id']
        {
            pattern: /^\/\/(\w+)\[@([^=]+)="([^"]+)"]$/,
            converter: (match) => `${match[1]}[${match[2]}='${match[3]}']`
        },
        // //header//button[@class='nav-button'] → header button[class='nav-button']
        {
            pattern: /^\/\/(\w+)\/\/(\w+)\[@class='([^']+)']$/,
            converter: (match) => `${match[1]} ${match[2]}[class='${match[3]}']`
        }
    ];

    for (const {pattern, converter} of conversions) {
        const match = xpath.match(pattern);
        if (match) {
            return converter(match);
        }
    }

    return null; // Pas de conversion possible
}

// ==========================================
// SYSTÈME DE CONVERSION MODULAIRE
// ==========================================

// Mapping des convertisseurs de commandes
const COMMAND_CONVERTERS = {
    // Navigation
    'open': (cmd) => `// Ouvrir la page\n    cy.visit('${handleVariables(cmd.Target)}');`,

    'refresh': () => `// Rafraîchir la page\n    cy.reload();`,

    'goBack': () => `// Revenir en arrière\n    cy.go('back');`,

    'goForward': () => `// Avancer\n    cy.go('forward');`,

    // Clics
    'click': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Cliquer sur l'élément\n    ${selector}.click();`;
    },

    'clickAndWait': (cmd) => COMMAND_CONVERTERS['click'](cmd),

    'clickAt': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const [x, y] = (cmd.Value || '0,0').split(',').map(v => v.trim());
        return `// Cliquer à une position spécifique\n    ${selector}.click(${x}, ${y});`;
    },

    'clickAtAndWait': (cmd) => COMMAND_CONVERTERS['clickAt'](cmd),

    'doubleClick': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Double-cliquer sur l'élément\n    ${selector}.dblclick();`;
    },

    'doubleClickAndWait': (cmd) => COMMAND_CONVERTERS['doubleClick'](cmd),

    'rightClick': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Clic droit sur l'élément\n    ${selector}.rightclick();`;
    },

    // Cases à cocher
    'check': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Cocher la case\n    ${selector}.check();`;
    },

    'uncheck': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Décocher la case\n    ${selector}.uncheck();`;
    },

    // Saisie de texte
    'type': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const value = handleVariables(cmd.Value).replace(/'/g, "\\'");
        return `// Saisir du texte\n    ${selector}.type('${value}');`;
    },

    'sendKeys': (cmd) => COMMAND_CONVERTERS['type'](cmd),

    'clear': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Effacer le champ\n    ${selector}.clear();`;
    },

    // Sélection
    'select': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const value = handleVariables(cmd.Value).replace('label=', '').replace('value=', '');
        return `// Sélectionner une option\n    ${selector}.select('${value}');`;
    },

    'submit': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Soumettre le formulaire\n    ${selector}.submit();`;
    },

    // Actions souris
    'mouseOver': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Survoler l'élément\n    ${selector}.trigger('mouseover');`;
    },

    'mouseOut': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Quitter le survol\n    ${selector}.trigger('mouseout');`;
    },

    // Attente
    'pause': (cmd) => {
        const time = cmd.Value || cmd.Target || '500'; // Réduit de 1000 à 500ms
        return `// Pause (considérez utiliser .should('be.visible') à la place)\n    cy.wait(${time});`;
    },

    'waitForElementVisible': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const timeout = cmd.Value ? `, { timeout: ${cmd.Value} }` : '';
        return `// Attendre la visibilité de l'élément\n    ${selector}.should('be.visible'${timeout});`;
    },

    'waitForElementPresent': (cmd) => COMMAND_CONVERTERS['waitForElementVisible'](cmd),

    'waitForText': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const text = handleVariables(cmd.Value);
        return `// Attendre que le texte apparaisse\n    ${selector}.should('contain', '${text}');`;
    },

    // Assertions (assert = échec du test si faux)
    'assertText': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const text = handleVariables(cmd.Value);
        return `// Vérifier le texte (assertion)\n    ${selector}.should('contain', '${text}');`;
    },

    'assertNotText': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const text = handleVariables(cmd.Value);
        return `// Vérifier que le texte n'est pas présent\n    ${selector}.should('not.contain', '${text}');`;
    },

    'assertTitle': (cmd) => {
        const title = handleVariables(cmd.Target);
        return `// Vérifier le titre de la page\n    cy.title().should('eq', '${title}');`;
    },

    'assertElementPresent': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Vérifier la présence de l'élément\n    ${selector}.should('exist');`;
    },

    'assertElementNotPresent': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Vérifier l'absence de l'élément\n    ${selector}.should('not.exist');`;
    },

    'assertValue': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const value = handleVariables(cmd.Value);
        return `// Vérifier la valeur\n    ${selector}.should('have.value', '${value}');`;
    },

    'assertEditable': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Vérifier que l'élément est éditable\n    ${selector}.should('not.be.disabled');`;
    },

    'assertNotEditable': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Vérifier que l'élément n'est pas éditable\n    ${selector}.should('be.disabled');`;
    },

    'assertChecked': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Vérifier que l'élément est coché\n    ${selector}.should('be.checked');`;
    },

    'assertNotChecked': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Vérifier que l'élément n'est pas coché\n    ${selector}.should('not.be.checked');`;
    },

    'assertAlert': (cmd) => {
        const text = handleVariables(cmd.Target);
        return `// Vérifier le message d'alerte\n    cy.on('window:alert', (str) => {\n      expect(str).to.equal('${text}');\n    });`;
    },

    'assertConfirmation': (cmd) => {
        const text = handleVariables(cmd.Target);
        return `// Vérifier le message de confirmation\n    cy.on('window:confirm', (str) => {\n      expect(str).to.equal('${text}');\n      return true; // Accepter la confirmation\n    });`;
    },

    // Vérifications (verify = continue même si faux)
    'verifyText': (cmd) => COMMAND_CONVERTERS['assertText'](cmd),
    'verifyNotText': (cmd) => COMMAND_CONVERTERS['assertNotText'](cmd),
    'verifyTitle': (cmd) => COMMAND_CONVERTERS['assertTitle'](cmd),
    'verifyElementPresent': (cmd) => COMMAND_CONVERTERS['assertElementPresent'](cmd),
    'verifyElementNotPresent': (cmd) => COMMAND_CONVERTERS['assertElementNotPresent'](cmd),
    'verifyValue': (cmd) => COMMAND_CONVERTERS['assertValue'](cmd),
    'verifyEditable': (cmd) => COMMAND_CONVERTERS['assertEditable'](cmd),
    'verifyNotEditable': (cmd) => COMMAND_CONVERTERS['assertNotEditable'](cmd),
    'verifyChecked': (cmd) => COMMAND_CONVERTERS['assertChecked'](cmd),
    'verifyNotChecked': (cmd) => COMMAND_CONVERTERS['assertNotChecked'](cmd),
    'verifyAlert': (cmd) => COMMAND_CONVERTERS['assertAlert'](cmd),
    'verifyConfirmation': (cmd) => COMMAND_CONVERTERS['assertConfirmation'](cmd),

    // Dialogues
    'answerOnNextPrompt': (cmd) => {
        const answer = handleVariables(cmd.Target);
        return `// Répondre au prochain prompt\n    cy.window().then((win) => {\n      cy.stub(win, 'prompt').returns('${answer}');\n    });`;
    },

    'acceptAlert': () => {
        return `// Accepter l'alerte (comportement par défaut de Cypress)\n    // Cypress accepte automatiquement les alertes`;
    },

    'acceptConfirmation': () => {
        return `// Accepter la confirmation (comportement par défaut de Cypress)\n    // Cypress accepte automatiquement les confirmations`;
    },

    'dismissConfirmation': () => {
        return `// Refuser la confirmation\n    cy.on('window:confirm', () => false);`;
    },

    // Variables et logging
    'store': (cmd) => {
        const varName = cmd.Value;
        const value = handleVariables(cmd.Target);
        return `// Stocker une valeur\n    const ${varName} = '${value}';`;
    },

    'storeText': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const varName = cmd.Value;
        return `// Stocker le texte de l'élément\n    ${selector}.invoke('text').as('${varName}');`;
    },

    'storeValue': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        const varName = cmd.Value;
        return `// Stocker la valeur de l'élément\n    ${selector}.invoke('val').as('${varName}');`;
    },

    'storeTitle': (cmd) => {
        const varName = cmd.Value;
        return `// Stocker le titre de la page\n    cy.title().as('${varName}');`;
    },

    'echo': (cmd) => {
        const message = handleVariables(cmd.Target);
        return `// Log dans la console\n    cy.log('${message}');`;
    },

    // Scripts
    'runScript': (cmd) => {
        const script = cmd.Target;
        return `// Exécuter du JavaScript\n    cy.window().then((win) => {\n      win.eval(\`${script}\`);\n    });`;
    },

    'executeScript': (cmd) => COMMAND_CONVERTERS['runScript'](cmd),

    'executeAsyncScript': (cmd) => {
        const script = cmd.Target;
        return `// Exécuter du JavaScript asynchrone\n    cy.window().then((win) => {\n      return new Promise((resolve) => {\n        win.eval(\`${script}\`);\n        resolve();\n      });\n    });`;
    },

    // Frames/iframes
    'selectFrame': (cmd) => {
        const frameSelector = cmd.Target.replace('index=', '').replace('relative=', '');
        if (frameSelector === 'relative=parent' || frameSelector === 'relative=top') {
            return `// Revenir au contexte parent\n    // Note: Cypress gère automatiquement les iframes`;
        }
        return `// Sélectionner une iframe\n    // Note: Utilisez le plugin cypress-iframe\n    // npm install -D cypress-iframe\n    // cy.frameLoaded('${frameSelector}').iframe()`;
    },

    'selectIFrame': (cmd) => COMMAND_CONVERTERS['selectFrame'](cmd),

    // Fenêtres
    'selectWindow': () => {
        return `// Note: selectWindow n'est pas supporté par Cypress\n    // Cypress teste dans un seul onglet`;
    },

    // Focus
    'focus': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Donner le focus à l'élément\n    ${selector}.focus();`;
    },

    'blur': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Retirer le focus de l'élément\n    ${selector}.blur();`;
    },

    // Scroll
    'scrollIntoView': (cmd) => {
        const selector = getSelector(cmd.Target, cmd.Targets);
        return `// Faire défiler jusqu'à l'élément\n    ${selector}.scrollIntoView();`;
    }
};

// Convertir une commande UI.Vision en commande Cypress
function convertCommand(cmd) {
    const converter = COMMAND_CONVERTERS[cmd.Command];

    if (converter) {
        return converter(cmd);
    }

    // Commande non supportée
    return `// ⚠️ Commande non supportée: ${cmd.Command}\n    // Target: ${cmd.Target || 'N/A'}\n    // Value: ${cmd.Value || 'N/A'}`;
}


function getSelector(target, targets) {
    if (!target) {
        return `cy.get('body') // ⚠️ Target manquant`;
    }

    function normalizeTarget(t) {
        return Array.isArray(t) ? t[0] : t;
    }

    // === PRIORITÉ 1 : ID ===
    if (target.startsWith('id=')) {
        const id = target.replace('id=', '');
        return `cy.get('#${escapeCssSelector(id)}')`;
    }

    if (targets && Array.isArray(targets)) {
        const idTarget = targets.find(t => {
            const selector = normalizeTarget(t);
            return selector && typeof selector === 'string' && selector.startsWith('id=');
        });
        if (idTarget) {
            const id = normalizeTarget(idTarget).replace('id=', '');
            return `cy.get('#${escapeCssSelector(id)}')`;
        }
    }

    // === PRIORITÉ 2 : NAME ===
    if (target.startsWith('name=')) {
        const name = target.replace('name=', '');
        return `cy.get('[name="${escapeCssSelector(name)}"]')`;
    }

    if (targets && Array.isArray(targets)) {
        const nameTarget = targets.find(t => {
            const selector = normalizeTarget(t);
            return selector && typeof selector === 'string' && selector.startsWith('name=');
        });
        if (nameTarget) {
            const name = normalizeTarget(nameTarget).replace('name=', '');
            return `cy.get('[name="${escapeCssSelector(name)}"]')`;
        }
    }

    // === PRIORITÉ 3 : CSS ===
    if (target.startsWith('css=')) {
        const css = target.replace('css=', '');
        return `cy.get('${escapeCssSelector(css)}')`;
    }

    if (targets && Array.isArray(targets)) {
        const cssTarget = targets.find(t => {
            const selector = normalizeTarget(t);
            return selector && typeof selector === 'string' && selector.startsWith('css=');
        });
        if (cssTarget) {
            const css = normalizeTarget(cssTarget).replace('css=', '');
            return `cy.get('${escapeCssSelector(css)}')`;
        }
    }

    // === PRIORITÉ 4 : LINKTEXT ===
    if (target.startsWith('linkText=')) {
        const text = target.replace('linkText=', '').replace(/@POS=\d+/, '');
        const escapedText = text.replace(/'/g, "\\'");
        return `cy.contains('a', '${escapedText}')`;
    }

    if (targets && Array.isArray(targets)) {
        const linkTarget = targets.find(t => {
            const selector = normalizeTarget(t);
            return selector && typeof selector === 'string' && selector.startsWith('linkText=');
        });
        if (linkTarget) {
            const text = normalizeTarget(linkTarget).replace('linkText=', '').replace(/@POS=\d+/, '');
            const escapedText = text.replace(/'/g, "\\'");
            return `cy.contains('a', '${escapedText}')`;
        }
    }

    // === PRIORITÉ 5 : XPATH ===
    if (target.startsWith('xpath=')) {
        const xpath = target.replace('xpath=', '');
        const cssEquivalent = tryConvertXpathToCss(xpath);

        if (cssEquivalent) {
            const needsFirst = needsFirstSelector(cssEquivalent, 'css');
            const selector = `cy.get('${escapeCssSelector(cssEquivalent)}')`;
            return needsFirst ? `${selector}.first()` : selector;
        }

        const escapedXpath = escapeCssSelector(xpath);
        return `cy.xpath('${escapedXpath}') // ⚠️ Nécessite: npm install -D cypress-xpath`;
    }

    if (targets && Array.isArray(targets)) {
        const xpathTarget = targets.find(t => {
            const selector = normalizeTarget(t);
            return selector && typeof selector === 'string' && selector.startsWith('xpath=');
        });
        if (xpathTarget) {
            const xpath = normalizeTarget(xpathTarget).replace('xpath=', '');
            const cssEquivalent = tryConvertXpathToCss(xpath);

            if (cssEquivalent) {
                const needsFirst = needsFirstSelector(cssEquivalent, 'css');
                const selector = `cy.get('${escapeCssSelector(cssEquivalent)}')`;
                return needsFirst ? `${selector}.first()` : selector;
            }
        }
    }

    return `cy.get('${escapeCssSelector(target)}')`;
}


// Échapper les sélecteurs CSS pour éviter les erreurs
function escapeCssSelector(selector) {
    // Remplacer les caractères qui pourraient causer des problèmes
    return selector.replace(/'/g, "\\'");
}

// Afficher une erreur
function showError(message) {
    const errorAlert = document.getElementById('errorAlert');
    errorAlert.textContent = message;
    errorAlert.classList.add('show');
    
    // Masquer après 5 secondes
    setTimeout(() => {
        errorAlert.classList.remove('show');
    }, 5000);
}

// Afficher un succès
function showSuccess(message) {
    const successAlert = document.getElementById('successAlert');
    successAlert.textContent = message;
    successAlert.classList.add('show');
    
    // Masquer après 5 secondes
    setTimeout(() => {
        successAlert.classList.remove('show');
    }, 5000);
}

// Mettre à jour les statistiques
function updateStats(commandCount, lineCount) {
    document.getElementById('commandCount').textContent = commandCount;
    document.getElementById('lineCount').textContent = lineCount;
    
    // Compter le nombre de tests générés
    const output = document.getElementById('outputCypress').value;
    const testMatches = output.match(/it\(/g);
    const testCount = testMatches ? testMatches.length : 0;
    document.getElementById('testCount').textContent = testCount;
}

// Copier dans le presse-papiers
function copyToClipboard() {
    const output = document.getElementById('outputCypress');
    output.select();
    
    // Utiliser l'API moderne du presse-papiers si disponible
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(output.value).then(() => {
            showCopyNotification();
        }).catch(() => {
            // Fallback vers l'ancienne méthode
            document.execCommand('copy');
            showCopyNotification();
        });
    } else {
        // Fallback pour les navigateurs plus anciens
        document.execCommand('copy');
        showCopyNotification();
    }
}

// Afficher la notification de copie
function showCopyNotification() {
    const notification = document.getElementById('copyNotification');
    notification.classList.add('show');
    setTimeout(() => {
        notification.classList.remove('show');
    }, 2000);
}

// Télécharger le fichier
function downloadFile() {
    const output = document.getElementById('outputCypress').value;
    const blob = new Blob([output], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    // Générer un nom de fichier basé sur le nom du test
    const input = document.getElementById('inputJson').value.trim();
    let filename = 'test.cy.js';
    
    try {
        const jsonData = JSON.parse(input);
        if (jsonData.Name) {
            filename = `${jsonData.Name}.cy.js`;
        }
    } catch (error) {
        // Utiliser le nom par défaut si le parsing échoue
    }
    
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showSuccess(`✓ Fichier téléchargé : ${filename}`);
}

// Charger un exemple
function loadExample() {
    // const example = require('./exemple.json');

    const example = {
        "Name": "login-page",
        "CreationDate": "2026-2-27",
        "Commands": [
            {
                "Command": "open",
                "Target": "https://practicetestautomation.com/practice-test-login/",
                "Value": "",
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=username",
                "Value": "",
                "Targets": [
                    "id=username",
                    "name=username",
                    "xpath=//*[@id=\"username\"]",
                    "xpath=//input[@id='username']",
                    "xpath=//input",
                    "css=#username"
                ],
                "Description": ""
            },
            {
                "Command": "type",
                "Target": "id=username",
                "Value": "student",
                "Targets": [
                    "id=username",
                    "name=username",
                    "xpath=//*[@id=\"username\"]",
                    "xpath=//input[@id='username']",
                    "xpath=//input",
                    "css=#username"
                ],
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=password",
                "Value": "",
                "Targets": [
                    "id=password",
                    "name=password",
                    "xpath=//*[@id=\"password\"]",
                    "xpath=//input[@id='password']",
                    "xpath=//div[2]/input",
                    "css=#password"
                ],
                "Description": ""
            },
            {
                "Command": "type",
                "Target": "id=password",
                "Value": "Password123",
                "Targets": [
                    "id=password",
                    "name=password",
                    "xpath=//*[@id=\"password\"]",
                    "xpath=//input[@id='password']",
                    "xpath=//div[2]/input",
                    "css=#password"
                ],
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=submit",
                "Value": "",
                "Targets": [
                    "id=submit",
                    "xpath=//*[@id=\"submit\"]",
                    "xpath=//button[@id='submit']",
                    "xpath=//section/div/button",
                    "css=#submit"
                ],
                "Description": ""
            },
            {
                "Command": "clickAndWait",
                "Target": "linkText=Log out",
                "Value": "",
                "Targets": [
                    "linkText=Log out",
                    "xpath=//*[@id=\"loop-container\"]/div/article/div[2]/div/div/div/a",
                    "xpath=//div[2]/div/div/div/a",
                    "css=#loop-container > div > article > div.post-content > div > div > div > a"
                ],
                "Description": ""
            },
            {
                "Command": "clickAndWait",
                "Target": "linkText=Home",
                "Value": "",
                "Targets": [
                    "linkText=Home",
                    "xpath=//*[@id=\"menu-item-43\"]/a",
                    "xpath=//li/a",
                    "css=#menu-item-43 > a"
                ],
                "Description": ""
            },
            {
                "Command": "clickAndWait",
                "Target": "linkText=Contact",
                "Value": "",
                "Targets": [
                    "linkText=Contact",
                    "xpath=//*[@id=\"menu-item-18\"]/a",
                    "xpath=//li[5]/a",
                    "css=#menu-item-18 > a"
                ],
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=wpforms-161-field_0",
                "Value": "",
                "Targets": [
                    "id=wpforms-161-field_0",
                    "name=wpforms[fields][0][first]",
                    "xpath=//*[@id=\"wpforms-161-field_0\"]",
                    "xpath=//input[@id='wpforms-161-field_0']",
                    "xpath=//input",
                    "css=#wpforms-161-field_0"
                ],
                "Description": ""
            },
            {
                "Command": "type",
                "Target": "id=wpforms-161-field_0",
                "Value": "Nicolas",
                "Targets": [
                    "id=wpforms-161-field_0",
                    "name=wpforms[fields][0][first]",
                    "xpath=//*[@id=\"wpforms-161-field_0\"]",
                    "xpath=//input[@id='wpforms-161-field_0']",
                    "xpath=//input",
                    "css=#wpforms-161-field_0"
                ],
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=wpforms-161-field_0-last",
                "Value": "",
                "Targets": [
                    "id=wpforms-161-field_0-last",
                    "name=wpforms[fields][0][last]",
                    "xpath=//*[@id=\"wpforms-161-field_0-last\"]",
                    "xpath=//input[@id='wpforms-161-field_0-last']",
                    "xpath=//div[2]/input",
                    "css=#wpforms-161-field_0-last"
                ],
                "Description": ""
            },
            {
                "Command": "type",
                "Target": "id=wpforms-161-field_0-last",
                "Value": "Nike",
                "Targets": [
                    "id=wpforms-161-field_0-last",
                    "name=wpforms[fields][0][last]",
                    "xpath=//*[@id=\"wpforms-161-field_0-last\"]",
                    "xpath=//input[@id='wpforms-161-field_0-last']",
                    "xpath=//div[2]/input",
                    "css=#wpforms-161-field_0-last"
                ],
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=wpforms-161-field_1",
                "Value": "",
                "Targets": [
                    "id=wpforms-161-field_1",
                    "name=wpforms[fields][1]",
                    "xpath=//*[@id=\"wpforms-161-field_1\"]",
                    "xpath=//input[@id='wpforms-161-field_1']",
                    "xpath=//form/div/div[2]/input",
                    "css=#wpforms-161-field_1"
                ],
                "Description": ""
            },
            {
                "Command": "type",
                "Target": "id=wpforms-161-field_1",
                "Value": "test@test.com",
                "Targets": [
                    "id=wpforms-161-field_1",
                    "name=wpforms[fields][1]",
                    "xpath=//*[@id=\"wpforms-161-field_1\"]",
                    "xpath=//input[@id='wpforms-161-field_1']",
                    "xpath=//form/div/div[2]/input",
                    "css=#wpforms-161-field_1"
                ],
                "Description": ""
            },
            {
                "Command": "click",
                "Target": "id=wpforms-161-field_2",
                "Value": "",
                "Targets": [
                    "id=wpforms-161-field_2",
                    "name=wpforms[fields][2]",
                    "xpath=//*[@id=\"wpforms-161-field_2\"]",
                    "xpath=//textarea[@id='wpforms-161-field_2']",
                    "xpath=//textarea",
                    "css=#wpforms-161-field_2"
                ],
                "Description": ""
            },
            {
                "Command": "type",
                "Target": "id=wpforms-161-field_2",
                "Value": "this is a test bibou",
                "Targets": [
                    "id=wpforms-161-field_2",
                    "name=wpforms[fields][2]",
                    "xpath=//*[@id=\"wpforms-161-field_2\"]",
                    "xpath=//textarea[@id='wpforms-161-field_2']",
                    "xpath=//textarea",
                    "css=#wpforms-161-field_2"
                ],
                "Description": ""
            },
            {
                "Command": "clickAndWait",
                "Target": "id=wpforms-submit-161",
                "Value": "",
                "Targets": [
                    "id=wpforms-submit-161",
                    "name=wpforms[submit]",
                    "xpath=//*[@id=\"wpforms-submit-161\"]",
                    "xpath=//button[@id='wpforms-submit-161']",
                    "xpath=//div[4]/button",
                    "css=#wpforms-submit-161"
                ],
                "Description": ""
            }
        ]
    };
    
    document.getElementById('inputJson').value = JSON.stringify(example, null, 2);
    showSuccess('✓ Exemple chargé avec succès !');
}

// Effacer l'entrée
function clearInput() {
    document.getElementById('inputJson').value = '';
    document.getElementById('outputCypress').value = '';
    document.getElementById('copyBtn').disabled = true;
    document.getElementById('downloadBtn').disabled = true;
    document.getElementById('commandCount').textContent = '0';
    document.getElementById('lineCount').textContent = '0';
    document.getElementById('testCount').textContent = '0';
    document.getElementById('errorAlert').classList.remove('show');
    document.getElementById('successAlert').classList.remove('show');
}

// Raccourcis clavier
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter pour convertir
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        convert();
    }
    
    // Ctrl/Cmd + S pour télécharger
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        const downloadBtn = document.getElementById('downloadBtn');
        if (!downloadBtn.disabled) {
            downloadFile();
        }
    }
});