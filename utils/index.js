const fs = require('fs')
const path = require('path')

function waitTime(time = 2000) {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve();
        }, time);
    })
}

module.exports = {
    waitTime
}