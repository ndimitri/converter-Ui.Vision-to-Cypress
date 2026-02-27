# UI.Vision → Cypress Converter

Convertisseur de tests UI.Vision vers Cypress avec support complet et architecture maintenable.

## ✨ Fonctionnalités

### 🎯 Support complet des commandes
- **50+ commandes UI.Vision** supportées
- Conversion intelligente des sélecteurs (id > name > css > linkText > xpath)
- Gestion des variables `${variable}`
- Conversion automatique des XPath simples vers CSS
- Suggestion du plugin `cypress-xpath` pour XPath complexes

### 🧠 Optimisations intelligentes (v2.1)
- **Détection du `.first()`** : Ajoute automatiquement `.first()` seulement quand nécessaire
- **Conversion XPath avancée** : Supporte 10+ patterns courants
- **Meilleure gestion des linkText** : Pas de `.first()` systématique
- **Hiérarchie optimale** : ID > Name > CSS > LinkText > XPath
- **Temps de pause réduits** : 500ms par défaut au lieu de 1000ms

### 🔧 Architecture maintenable
- **Système modulaire** : Chaque commande dans `COMMAND_CONVERTERS`
- Ajout de nouvelles commandes en une seule ligne
- Code factorisé et réutilisable
- Validation des sélecteurs avec messages d'erreur clairs

### 📋 Commandes supportées

#### Navigation
- `open` - Ouvrir une page
- `refresh` - Rafraîchir la page
- `goBack` - Revenir en arrière
- `goForward` - Avancer

#### Interactions
- `click` / `clickAndWait` - Cliquer sur un élément
- `clickAt` / `clickAtAndWait` - Cliquer à une position spécifique
- `doubleClick` / `doubleClickAndWait` - Double-clic
- `rightClick` - Clic droit
- `check` / `uncheck` - Cases à cocher
- `mouseOver` / `mouseOut` - Survol souris
- `focus` / `blur` - Gestion du focus

#### Saisie
- `type` / `sendKeys` - Saisir du texte
- `clear` - Effacer un champ
- `select` - Sélectionner une option
- `submit` - Soumettre un formulaire

#### Attente
- `pause` - Pause temporelle
- `waitForElementVisible` / `waitForElementPresent` - Attendre un élément
- `waitForText` - Attendre un texte

#### Assertions (échec si faux)
- `assertText` / `assertNotText` - Vérifier le texte
- `assertTitle` - Vérifier le titre
- `assertValue` - Vérifier la valeur
- `assertElementPresent` / `assertElementNotPresent` - Présence d'élément
- `assertEditable` / `assertNotEditable` - État éditable
- `assertChecked` / `assertNotChecked` - État coché
- `assertAlert` / `assertConfirmation` - Dialogues

#### Vérifications (continue si faux)
- Toutes les assertions ont leur équivalent `verify*`

#### Dialogues
- `answerOnNextPrompt` - Répondre à un prompt
- `acceptAlert` / `acceptConfirmation` - Accepter
- `dismissConfirmation` - Refuser

#### Variables & Logging
- `store` - Stocker une valeur
- `storeText` / `storeValue` / `storeTitle` - Stocker depuis le DOM
- `echo` - Logger un message

#### Scripts
- `runScript` / `executeScript` - Exécuter du JavaScript
- `executeAsyncScript` - JavaScript asynchrone

#### Frames & Scroll
- `selectFrame` / `selectIFrame` - Gérer les iframes
- `scrollIntoView` - Faire défiler jusqu'à un élément

## 🚀 Utilisation

1. **Ouvrez** `index.html` dans votre navigateur
2. **Collez** votre JSON UI.Vision dans le champ de gauche
3. **Cliquez** sur "Convertir" ou utilisez `Ctrl+Enter`
4. **Copiez** le code Cypress généré ou téléchargez-le

### Raccourcis clavier
- `Ctrl+Enter` : Convertir
- `Ctrl+S` : Télécharger le fichier

## 📝 Exemples

### Variables UI.Vision
```json
{
  "Command": "type",
  "Target": "id=username",
  "Value": "${myUsername}"
}
```
→ Géré automatiquement dans Cypress

### XPath simple (converti automatiquement)
```json
{
  "Command": "click",
  "Target": "xpath=//div[@id='myButton']"
}
```
→ Converti en `cy.get('#myButton')`

### XPath complexe (plugin suggéré)
```json
{
  "Command": "click",
  "Target": "xpath=//div[contains(@class, 'dynamic')]/button[2]"
}
```
→ Suggestion : `npm install -D cypress-xpath`

### Optimisations v2.1

#### Détection intelligente du `.first()`
```json
{
  "Command": "click",
  "Target": "xpath=//button[@type='submit']"
}
```
**Avant** : `cy.xpath('//button[@type="submit"]')` (nécessite plugin)  
**Après** : `cy.get('button[type='submit']').first()` (CSS + détection auto)

#### LinkText sans `.first()` systématique
```json
{
  "Command": "click",
  "Target": "linkText=Cliquez ici"
}
```
**Avant** : `cy.contains('a', 'Cliquez ici').first()`  
**Après** : `cy.contains('a', 'Cliquez ici')` (utilisateur décide)

#### Pause optimisée
```json
{
  "Command": "pause",
  "Target": "",
  "Value": ""
}
```
**Avant** : `cy.wait(1000);`  
**Après** : `cy.wait(500); // Considérez .should('be.visible')`

## 🛠️ Développement

### Ajouter une nouvelle commande

Ajoutez simplement une entrée dans `COMMAND_CONVERTERS` :

```javascript
const COMMAND_CONVERTERS = {
  // ...existing code...
  
  'maNouvelle': (cmd) => {
    const selector = getSelector(cmd.Target, cmd.Targets);
    const value = handleVariables(cmd.Value);
    return `// Ma nouvelle commande\n    ${selector}.maMethode('${value}');`;
  },
  
  // ...existing code...
};
```

### Architecture

```
converter.js
├── handleVariables()       # Gestion ${variable}
├── tryConvertXpathToCss()  # Conversion XPath → CSS
├── COMMAND_CONVERTERS      # Mapping modulaire
├── convertCommand()        # Dispatcher principal
├── getSelector()           # Extraction intelligente des sélecteurs
└── escapeCssSelector()     # Validation et échappement
```

## 📊 Statistiques

Le convertisseur affiche :
- Nombre de commandes converties
- Nombre de lignes de code générées
- Nombre de tests créés

## ⚠️ Notes importantes

### Iframes
Cypress ne gère pas nativement les iframes comme Selenium. Pour les iframes, installez :
```bash
npm install -D cypress-iframe
```

### Multi-fenêtres
Cypress ne supporte pas le multi-onglets. Les tests doivent être adaptés.

### XPath
Les XPath simples sont convertis automatiquement. Pour les XPath complexes :
```bash
npm install -D cypress-xpath
```
Puis dans `cypress/support/e2e.js` :
```javascript
require('cypress-xpath');
```

## 🎯 Bonnes pratiques

1. **Préférez les sélecteurs id** : Plus stables et performants
2. **Évitez les XPath complexes** : Convertissez-les manuellement en CSS si possible
3. **Testez le code généré** : Vérifiez toujours dans Cypress
4. **Adaptez si nécessaire** : Le convertisseur génère du code de base, personnalisez-le

## 📄 Licence

MIT

## 🤝 Contribution

Les contributions sont les bienvenues ! Pour ajouter des commandes :
1. Ajoutez l'entrée dans `COMMAND_CONVERTERS`
2. Testez avec un exemple UI.Vision
3. Documentez dans ce README

