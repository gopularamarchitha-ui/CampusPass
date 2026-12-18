const env = require('../config/env');

let activePhase = env.dbPhase;

function setActivePhase(phase) {
  activePhase = (phase || 'sqlite').toLowerCase();
}

function getActivePhase() {
  return activePhase;
}

function getRepos() {
  if (activePhase === 'mongodb') {
    return require('../database/mongodb/repositories');
  }
  return require('../database/sqlite/repositories');
}

module.exports = { getRepos, setActivePhase, getActivePhase };
