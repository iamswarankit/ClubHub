const bcrypt = require('bcrypt');
const fs = require('fs');

bcrypt.hash('1234', 10)
  .then(hash => fs.writeFileSync('hash.txt', hash))
  .catch(err => fs.writeFileSync('hash.txt', 'ERROR:' + err));
