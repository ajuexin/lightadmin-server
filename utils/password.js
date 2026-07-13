const CryptoJS = require('crypto-js');
// 密钥和初始化向量
const key = CryptoJS.enc.Hex.parse('0123456789abcdef0123456789abcdef'); // 256位密钥
const iv = CryptoJS.enc.Hex.parse('abcdef9876543210abcdef9876543210');  // 128位初始化向量

// 加密函数
function encrypt(text) {
    let encrypted = CryptoJS.AES.encrypt(text, key, {
        iv: iv,
        padding: CryptoJS.pad.Pkcs7,
        mode: CryptoJS.mode.CBC
    });
    return iv.toString() + ':' + encrypted.toString();
}

// 解密函数
function decrypt(text) {
    let textParts = text.split(':');
    let iv = CryptoJS.enc.Hex.parse(textParts.shift());
    let encryptedText = textParts.join(':');
    let decrypted = CryptoJS.AES.decrypt(encryptedText, key, {
        iv: iv,
        padding: CryptoJS.pad.Pkcs7,
        mode: CryptoJS.mode.CBC
    });
    return decrypted.toString(CryptoJS.enc.Utf8);
}

module.exports = {
    encrypt,
    decrypt
}
