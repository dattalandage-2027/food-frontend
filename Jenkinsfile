pipeline {
  agent {
    label 'docker-ci'
  }

  triggers {
    githubPush()
  }

  options {
    timestamps()
    timeout(time: 30, unit: 'MINUTES')
    disableConcurrentBuilds()
    skipDefaultCheckout(true)
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }

  environment {
    IMAGE_NAME = 'food-frontend'
    TRIVY_IMAGE = 'aquasec/trivy:0.77.0'
  }

  stages {
    stage('Checkout') {
      steps {
        sh '''
          docker run --rm --user root \
            --volume "$WORKSPACE:/workspace" \
            alpine:3.22 \
            sh -c 'rm -rf /workspace/node_modules /workspace/coverage /workspace/dist /workspace/trivy-reports /workspace/*.tsbuildinfo'
        '''
        deleteDir()
        checkout scm
        script {
          def checkedOutCommit = sh(
            script: 'git rev-parse HEAD',
            returnStdout: true
          ).trim()
          def devCommit = sh(
            script: 'git rev-parse --verify refs/remotes/origin/dev',
            returnStdout: true
          ).trim()

          if (checkedOutCommit != devCommit) {
            error('This CI job accepts only the latest commit from the dev branch.')
          }

          env.IMAGE_TAG = sh(
            script: 'git rev-parse --short=12 HEAD',
            returnStdout: true
          ).trim()
          env.IMAGE_REF = "${env.IMAGE_NAME}:${env.IMAGE_TAG}"
          currentBuild.description = env.IMAGE_REF
        }
      }
    }

    stage('Source Security Scan') {
      steps {
        sh '''
          mkdir -p trivy-reports

          source_scan_status=0
          docker run --rm \
            --volume "$WORKSPACE:/workspace" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" fs \
            --scanners vuln,misconfig \
            --severity HIGH,CRITICAL \
            --ignore-unfixed \
            --exit-code 1 \
            --format template \
            --template '@contrib/html.tpl' \
            --output /workspace/trivy-reports/source-report.html \
            /workspace || source_scan_status=$?

          sh .jenkins/format-trivy-report.sh trivy-reports/source-report.html

          secret_scan_status=0
          docker run --rm \
            --volume "$WORKSPACE:/workspace:ro" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" fs \
            --scanners secret \
            --exit-code 1 \
            /workspace || secret_scan_status=$?

          if [ "$source_scan_status" -ne 0 ] || [ "$secret_scan_status" -ne 0 ]; then
            echo 'Trivy found a blocking source vulnerability, misconfiguration, or secret.'
            exit 1
          fi
        '''
      }
    }

    stage('Validate Application') {
      agent {
        docker {
          image 'oven/bun:1.4.4'
          args '--user root --env HOME=/tmp'
          reuseNode true
        }
      }
      stages {
        stage('Install Dependencies') {
          steps {
            sh 'bun install --frozen-lockfile'
          }
        }

        stage('Unit Tests') {
          steps {
            sh 'bun run test:ci'
          }
        }

        stage('Type Check') {
          steps {
            sh 'bun run typecheck'
          }
        }
      }
    }

    stage('Docker Build') {
      steps {
        withCredentials([file(credentialsId: 'food-frontend-env', variable: 'FRONTEND_ENV_FILE')]) {
          sh '''
            DOCKER_BUILDKIT=1 docker build \
              --secret id=frontend_env,src="$FRONTEND_ENV_FILE" \
              --file Dockerfile.multistage \
              --tag "$IMAGE_REF" \
              .
          '''
        }
      }
    }

    stage('Container Image Scan') {
      steps {
        sh '''
          image_scan_status=0
          docker run --rm \
            --volume /var/run/docker.sock:/var/run/docker.sock \
            --volume "$WORKSPACE:/workspace" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" image \
            --scanners vuln,misconfig \
            --severity HIGH,CRITICAL \
            --ignore-unfixed \
            --exit-code 1 \
            --format template \
            --template '@contrib/html.tpl' \
            --output /workspace/trivy-reports/image-report.html \
            "$IMAGE_REF" || image_scan_status=$?

          sh .jenkins/format-trivy-report.sh trivy-reports/image-report.html

          if [ "$image_scan_status" -ne 0 ]; then
            echo 'Trivy found a blocking vulnerability or misconfiguration in the container image.'
            exit 1
          fi
        '''
      }
    }

    stage('Docker Retention') {
      steps {
        sh '''
          old_images="$(
            docker image ls \
              --filter "reference=${IMAGE_NAME}:*" \
              --format '{{.Repository}}:{{.Tag}}' | \
            awk -v current="$IMAGE_REF" '$0 != current { count++; if (count > 4) print }'
          )"

          if [ -n "$old_images" ]; then
            printf '%s\n' "$old_images" | xargs -r docker image rm || true
          fi

          docker image prune --force --filter 'until=168h'
          docker builder prune --force --filter 'until=168h'
        '''
      }
    }

  }

  post {
    always {
      script {
        if (fileExists('trivy-reports/source-report.html')) {
          publishHTML(target: [
            allowMissing: false,
            alwaysLinkToLastBuild: true,
            includes: '**/*',
            keepAll: true,
            reportDir: 'trivy-reports',
            reportFiles: 'source-report.html',
            reportName: 'Trivy Source Report',
            reportTitles: 'Source Security Scan'
          ])
        }

        if (fileExists('trivy-reports/image-report.html')) {
          publishHTML(target: [
            allowMissing: false,
            alwaysLinkToLastBuild: true,
            includes: '**/*',
            keepAll: true,
            reportDir: 'trivy-reports',
            reportFiles: 'image-report.html',
            reportName: 'Trivy Image Report',
            reportTitles: 'Container Image Scan'
          ])
        }
      }
    }
    success {
      echo "CI completed successfully. Local image: ${env.IMAGE_REF}"
    }
  }
}
