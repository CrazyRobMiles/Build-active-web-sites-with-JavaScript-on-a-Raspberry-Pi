// Hash demo
// Makes two hashes of the same password, then checks some passwords against one of them
// Use it like this: node hash_demo.js

const bcrypt = require("bcrypt");

async function hashDemo() {
    const password = "custardcream";

    // Make two hashes of the same password
    const firstHash = await bcrypt.hash(password, 10);
    const secondHash = await bcrypt.hash(password, 10);

    console.log(`Password:    ${password}`);
    console.log(`First hash:  ${firstHash}`);
    console.log(`Second hash: ${secondHash}`);

    // Check two passwords against the first hash
    const rightMatches = await bcrypt.compare("custardcream", firstHash);
    const wrongMatches = await bcrypt.compare("bourbon", firstHash);

    console.log(`custardcream matches: ${rightMatches}`);
    console.log(`bourbon matches:      ${wrongMatches}`);
}

hashDemo();
