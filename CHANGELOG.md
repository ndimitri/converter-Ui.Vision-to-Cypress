# Changelog

## [2.1.0] - 2026-02-24

### 🚀 Optimisations intelligentes

#### Ajouté
- **Détection intelligente du `.first()`** via `needsFirstSelector()`
  - Ajoute `.first()` uniquement quand nécessaire
  - Basé sur le type de sélecteur (génériques vs spécifiques)
  - Optimise les XPath convertis automatiquement
  
- **Conversion XPath → CSS améliorée**
  - Supporte les patterns Wikipedia : `//header//button[@class='nav']`
  - Supporte les attributs text() : `//button[text()='Click']`
  - Supports les patterns doubles et triples d'attributs
  
- **Meilleure gestion des linkText**
  - N'ajoute plus `.first()` systématiquement
  - Laisse le choix à l'utilisateur quand c'est utile

#### Amélioré
- **Hiérarchie des sélecteurs** : ID > Name > CSS > LinkText > XPath
  - Appliquée rigoureusement dans `getSelector()`
  - Cherche dans `Target` puis `Targets[]`
  
- **Temps de pause réduits** : 500ms au lieu de 1000ms
  - Avec suggestion d'utiliser `.should('be.visible')` à la place
  
- **Patterns XPath** : 10 patterns courants supportés
  - Guillemets simples et doubles
  - Attributs multiples
  - Patterns imbriqués

#### Technique
- Refactorisation complète de `getSelector()`
- Meilleure validation des sélecteurs
- Code plus lisible et maintenable

---

## [2.0.0] - 2026-02-24

### 🚀 Refactorisation majeure pour la maintenabilité

#### Ajouté
- **Architecture modulaire** : Système `COMMAND_CONVERTERS` avec mapping
- **40+ nouvelles commandes** supportées :
  - `clickAt`, `clickAtAndWait` - Clics avec coordonnées
  - `doubleClick`, `doubleClickAndWait` - Double-clic
  - `rightClick` - Clic droit
  - `check`, `uncheck` - Cases à cocher
  - `assertTitle`, `verifyTitle` - Vérification du titre
  - `assertAlert`, `verifyAlert` - Vérification des alertes
  - `assertConfirmation`, `verifyConfirmation` - Vérification des confirmations
  - `assertEditable`, `assertNotEditable` - État éditable
  - `assertChecked`, `assertNotChecked` - État coché
  - `assertElementNotPresent`, `verifyElementNotPresent` - Absence d'élément
  - `assertNotText`, `verifyNotText` - Texte absent
  - `answerOnNextPrompt` - Répondre aux prompts
  - `acceptAlert`, `acceptConfirmation`, `dismissConfirmation` - Gestion des dialogues
  - `store`, `storeText`, `storeValue`, `storeTitle` - Variables
  - `echo` - Logging
  - `runScript`, `executeScript`, `executeAsyncScript` - JavaScript
  - `selectFrame`, `selectIFrame` - Gestion des iframes
  - `focus`, `blur` - Gestion du focus
  - `mouseOut` - Sortie de survol
  - `scrollIntoView` - Défilement
  - `waitForText` - Attente de texte
- **Gestion des variables** : Support de `${variable}` via `handleVariables()`
- **Conversion XPath** : Conversion automatique XPath simples → CSS
- **Validation des sélecteurs** : Messages d'erreur clairs avec `⚠️`
- **Documentation complète** : README.md avec exemples et architecture

#### Amélioré
- `getSelector()` : Gestion améliorée des XPath avec conversion intelligente
- `getSelector()` : Support des tableaux imbriqués dans `Targets`
- `getSelector()` : Suggestion du plugin `cypress-xpath` pour XPath complexes
- Tous les `verify*` et `assert*` ont maintenant leur propre implémentation
- Meilleure gestion des cas edge (target manquant, valeurs nulles)

#### Changé
- **BREAKING**: `convertCommand()` utilise maintenant `COMMAND_CONVERTERS`
- Structure du code : Fonctions utilitaires avant les convertisseurs
- Commentaires améliorés avec emojis et structure claire

#### Technique
- Ajout de `handleVariables()` pour la gestion des variables UI.Vision
- Ajout de `tryConvertXpathToCss()` pour la conversion XPath
- Amélioration de `escapeCssSelector()` pour une meilleure sécurité
- Tous les `verify*` référencent `assert*` via `COMMAND_CONVERTERS['assert*']`

### 📊 Statistiques
- **50+ commandes** UI.Vision supportées (vs 15 avant)
- **Architecture modulaire** : 1 ligne pour ajouter une commande
- **Code maintenable** : 350+ lignes de convertisseurs bien organisés

---

## [1.0.0] - Version initiale

### Ajouté
- Conversion basique UI.Vision → Cypress
- Support de 15 commandes essentielles
- Interface utilisateur avec statistiques
- Copie dans le presse-papiers
- Téléchargement de fichiers
- Chargement d'exemples



