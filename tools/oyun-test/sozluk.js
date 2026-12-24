// Testler için sınav havuzu (tarayıcıdaki havuz.js ile aynı)
const path = require('path'), kok = path.join(__dirname, '..', '..');
global.window = global.window || {};
require(path.join(kok, 'data', 'decks.js')); require(path.join(kok, 'data', 'exam.js'));
module.exports = require(path.join(kok, 'oyun', 'havuz.js'))(window.EXAM_DATA, window.DECK_DATA);
