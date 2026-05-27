const https = require('https');

const urls = [
  'https://github.com/google/fonts/raw/main/apache/roboto/static/Roboto-Regular.ttf',
  'https://github.com/google/fonts/raw/main/apache/roboto/Roboto-Regular.ttf',
  'https://github.com/google/fonts/raw/main/ofl/inter/static/Inter-Regular.ttf',
  'https://github.com/google/fonts/raw/main/ofl/inter/Inter-Regular.ttf',
  'https://github.com/rsms/inter/raw/master/docs/font-files/Inter-Regular.ttf',
  'https://github.com/rsms/inter/raw/main/docs/font-files/Inter-Regular.ttf',
  'https://github.com/googlefonts/roboto/raw/main/src/hinted/Roboto-Regular.ttf',
  'https://github.com/googlefonts/roboto/raw/master/src/hinted/Roboto-Regular.ttf',
  'https://github.com/googlefonts/roboto-2/raw/main/src/hinted/Roboto-Regular.ttf',
];

function checkUrl(url) {
  return new Promise((resolve) => {
    https.request(url, { method: 'HEAD' }, (res) => {
      console.log(`${url} => ${res.statusCode}`);
      resolve(res.statusCode === 200 || res.statusCode === 302);
    }).on('error', (err) => {
      console.log(`${url} => ERROR: ${err.message}`);
      resolve(false);
    }).end();
  });
}

async function main() {
  for (const url of urls) {
    await checkUrl(url);
  }
}

main();
