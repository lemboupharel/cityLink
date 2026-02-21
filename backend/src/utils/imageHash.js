const crypto = require('crypto');
const fs = require('fs');

/**
 * Generate MD5 hash of an image file
 * @param {string} filePath - Path to the image file
 * @returns {Promise<string>} - MD5 hash of the file
 */
const generateImageHash = (filePath) => {
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash('md5');
        const stream = fs.createReadStream(filePath);

        stream.on('data', (data) => hash.update(data));
        stream.on('end', () => resolve(hash.digest('hex')));
        stream.on('error', (err) => reject(err));
    });
};

/**
 * Generate hash from buffer (for uploaded files in memory)
 * @param {Buffer} buffer - File buffer
 * @returns {string} - MD5 hash
 */
const generateImageHashFromBuffer = (buffer) => {
    return crypto.createHash('md5').update(buffer).digest('hex');
};

module.exports = {
    generateImageHash,
    generateImageHashFromBuffer
};
