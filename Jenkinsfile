pipeline {
    agent {label 'Local'}

    environment {
        IMAGE_NAME = 'smart_vehicle_fe'
        IMAGE_TAG = '1.0'
        IMAGE_TAR = 'smart_vehicle_fe.tar'
        // TARGET_HOST = '68.178.203.99'
         //DEPLOY_DIR = '/home/appusr/application/smv_fe/smv_fe
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Image') {
            steps {
                script {
                    def timestamp = new Date().format("yyyy-MM-dd_HH-mm-ss")
                    def tarName = "smart_vehicle_fe_${timestamp}.tar"
                    def tarPath = "/tmp/${tarName}"
        
                    sh """
                        docker build --no-cache -t ${IMAGE_NAME}:${IMAGE_TAG} .
                        docker save -o ${tarPath} ${IMAGE_NAME}:${IMAGE_TAG}
                        sudo mv ${tarPath} /home/emcftpuser1/ftp/builds/${tarName}
                        docker compose down
                        docker compose up -d
                        docker system prune -f
                    """
                }
            }
        }
    }
    post {
        success {
            echo "✅ Deployment successful"
        }
        failure {
            echo "❌ Deployment failed"
        }
    }
}
