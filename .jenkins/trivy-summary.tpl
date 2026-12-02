{{- $critical := 0 -}}
{{- $high := 0 -}}
{{- $low := 0 -}}
{{- range . -}}
  {{- range .Vulnerabilities -}}
    {{- if eq .Severity "CRITICAL" }}{{ $critical = add $critical 1 }}{{ end -}}
    {{- if eq .Severity "HIGH" }}{{ $high = add $high 1 }}{{ end -}}
    {{- if eq .Severity "LOW" }}{{ $low = add $low 1 }}{{ end -}}
  {{- end -}}
  {{- range .Misconfigurations -}}
    {{- if eq .Severity "CRITICAL" }}{{ $critical = add $critical 1 }}{{ end -}}
    {{- if eq .Severity "HIGH" }}{{ $high = add $high 1 }}{{ end -}}
    {{- if eq .Severity "LOW" }}{{ $low = add $low 1 }}{{ end -}}
  {{- end -}}
  {{- range .Secrets -}}
    {{- if eq .Severity "CRITICAL" }}{{ $critical = add $critical 1 }}{{ end -}}
    {{- if eq .Severity "HIGH" }}{{ $high = add $high 1 }}{{ end -}}
    {{- if eq .Severity "LOW" }}{{ $low = add $low 1 }}{{ end -}}
  {{- end -}}
{{- end -}}
CRITICAL: {{ $critical }}
HIGH: {{ $high }}
LOW: {{ $low }}
