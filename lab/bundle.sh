#!/bin/sh
# Makes lab-test.tar.gz: the lab page plus the few app files it needs, for putting on an https
# address so phones and Chromebooks can use WebGPU. Temporary: delete it from the server after testing.
set -e
cd "$(dirname "$0")/.."
rm -rf /tmp/lab-test && mkdir -p /tmp/lab-test/tests
cp -R lab /tmp/lab-test/lab
rm -f /tmp/lab-test/lab/serve.mjs /tmp/lab-test/lab/bundle.sh /tmp/lab-test/lab/README.md
cp -R js /tmp/lab-test/js
cp -R tests/fixtures /tmp/lab-test/tests/fixtures
tar -czf lab-test.tar.gz -C /tmp lab-test
echo "Made lab-test.tar.gz. Extract it so the page is at .../lab-test/lab/index.html"
