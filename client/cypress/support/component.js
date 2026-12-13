// Global design-system styles are imported in main.jsx only, so component
// tests must load them explicitly. Without this the CSS custom properties
// (tokens) and utility classes are missing and components render unstyled.
import '../../src/styles/base.css';
import './commands';
import { mount } from 'cypress/react';
import '@cypress/code-coverage/support';

Cypress.Commands.add('mount', mount);
