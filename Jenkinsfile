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
    ECR_REGISTRY = '751605535878.dkr.ecr.ap-south-1.amazonaws.com'
    ECR_IMAGE = '751605535878.dkr.ecr.ap-south-1.amazonaws.com/hipal:frontend-latest'
  }

  stages {
    stage('Checkout') {
      steps {
        sh '''
          docker run --rm --user root \
            --volume "$WORKSPACE:/workspace" \
            alpine:3.22 \
            sh -c 'rm -rf /workspace/node_modules /workspace/coverage /workspace/dist /workspace/.scannerwork /workspace/*.tsbuildinfo'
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
          set +x
          echo 'Trivy source scan summary:'

          docker run --rm \
            --volume "$WORKSPACE:/workspace:ro" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" fs \
            --quiet \
            --scanners vuln,misconfig,secret \
            --severity LOW,HIGH,CRITICAL \
            --exit-code 0 \
            --format template \
            --template '@/workspace/.jenkins/trivy-summary.tpl' \
            /workspace

          gate_status=0
          docker run --rm \
            --volume "$WORKSPACE:/workspace:ro" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" fs \
            --quiet \
            --scanners vuln,misconfig,secret \
            --severity CRITICAL \
            --exit-code 1 \
            --format template \
            --template '@/workspace/.jenkins/trivy-summary.tpl' \
            /workspace > /dev/null || gate_status=$?

          if [ "$gate_status" -ne 0 ]; then
            echo 'FAILED: Trivy found CRITICAL source findings.'
            exit 1
          fi

          echo 'PASSED: No blocking source findings.'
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

    stage('SonarQube Analysis') {
      steps {
        withSonarQubeEnv('local-sonarqube') {
          sh '''
            set +x
            docker run --rm \
              --user "$(id -u):$(id -g)" \
              --volume "$WORKSPACE:/usr/src" \
              --workdir /usr/src \
              --env SONAR_HOST_URL="$SONAR_HOST_URL" \
              --env SONAR_TOKEN="$SONAR_AUTH_TOKEN" \
              --env SONAR_USER_HOME=/tmp/.sonar \
              --env SCANNER_WORKDIR_PATH=/usr/src/.scannerwork \
              sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 \
              -Dsonar.projectVersion="$BUILD_NUMBER"
          '''
        }
      }
    }

    stage('SonarQube Quality Gate') {
      steps {
        timeout(time: 10, unit: 'MINUTES') {
          waitForQualityGate abortPipeline: true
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
          set +x
          echo 'Trivy container image scan summary:'

          docker run --rm \
            --volume /var/run/docker.sock:/var/run/docker.sock \
            --volume "$WORKSPACE:/workspace:ro" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" image \
            --quiet \
            --scanners vuln,misconfig \
            --severity LOW,HIGH,CRITICAL \
            --exit-code 0 \
            --format template \
            --template '@/workspace/.jenkins/trivy-summary.tpl' \
            "$IMAGE_REF"

          gate_status=0
          docker run --rm \
            --volume /var/run/docker.sock:/var/run/docker.sock \
            --volume "$WORKSPACE:/workspace:ro" \
            --volume trivy-cache:/root/.cache/ \
            "$TRIVY_IMAGE" image \
            --quiet \
            --scanners vuln,misconfig \
            --severity CRITICAL \
            --exit-code 1 \
            --format template \
            --template '@/workspace/.jenkins/trivy-summary.tpl' \
            "$IMAGE_REF" > /dev/null || gate_status=$?

          if [ "$gate_status" -ne 0 ]; then
            echo 'FAILED: Trivy found CRITICAL container image findings.'
            exit 1
          fi

          echo 'PASSED: No blocking container image findings.'
        '''
      }
    }

    stage('Push to ECR') {
      steps {
        withCredentials([[$class: 'AmazonWebServicesCredentialsBinding', credentialsId: 'aws-ecr-push']]) {
          sh '''
            set -eu
            trap 'docker logout "$ECR_REGISTRY" >/dev/null 2>&1 || true' EXIT
            aws ecr get-login-password --region ap-south-1 | \
              docker login --username AWS --password-stdin "$ECR_REGISTRY"
            docker tag "$IMAGE_REF" "$ECR_IMAGE"
            docker push "$ECR_IMAGE"
            echo "Pushed $ECR_IMAGE"
          '''
        }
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
    success {
      echo "CI completed successfully. ECR image: ${env.ECR_IMAGE}"
    }
  }
}
