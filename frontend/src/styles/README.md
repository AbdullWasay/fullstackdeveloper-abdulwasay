# Styles Organization

This folder contains all the organized CSS files for the application, following a modular and maintainable structure.

## File Structure

```
styles/
├── index.css          # Main entry point - imports all other CSS files
├── variables.css      # CSS custom properties and design tokens
├── global.css         # Global styles, resets, and utility classes
├── auth.css          # Authentication component styles
└── README.md         # This documentation file
```

## Usage

Import the main styles file in your App.js:

```javascript
import './styles/index.css';
```

This will automatically include all the organized styles in the correct order.


### Spacing
- **System**: rem-based spacing from 0.25rem to 8rem
- **Consistent**: Uses CSS custom properties for maintainability

### Components

## Maintenance
- **Components**: Keep component styles in separate files
- **Utilities**: Add new utility classes to `global.css`
