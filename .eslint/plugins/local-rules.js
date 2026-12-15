import noComments from '../rules/no-comments.js';
import noHardcodedUIText from '../rules/no-hardcoded-ui-text.js';
import noReexport from '../rules/no-reexport.js';

export default {
  rules: {
    'no-comments': noComments,
    'no-hardcoded-ui-text': noHardcodedUIText,
    'no-reexport': noReexport
  }
};
