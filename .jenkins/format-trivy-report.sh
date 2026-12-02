#!/bin/sh

set -eu

report_file="$1"

if [ ! -f "$report_file" ]; then
  exit 0
fi

temporary_file="${report_file}.tmp"

awk '
  index($0, "<style>") { skip = 1; next }
  index($0, "</style>") { skip = 0; next }
  index($0, "<script>") { skip = 1; next }
  index($0, "</script>") { skip = 0; next }
  {
    print
    if (index($0, "<head>")) {
      print "  <link rel=\"stylesheet\" href=\"trivy-report.css\">"
    }
  }
' "$report_file" > "$temporary_file"

mv "$temporary_file" "$report_file"
cp .jenkins/trivy-report.css "$(dirname "$report_file")/trivy-report.css"

