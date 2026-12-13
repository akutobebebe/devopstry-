<p align="center">
  <img src="docs/tempo.gif" width="100%" alt="Шахова партія біля вікна у світлі заходу сонця">
</p>

<h1 align="center">♞ Tempo</h1>
<p align="center"><strong>Тренажер шахових дебютів українською</strong><br>
Шість ліній · Дві сторони · 36 ходів, які варто зрозуміти</p>

<p align="center">
  <a href="#play">Як грати</a> ·
  <a href="#start">Запуск</a> ·
  <a href="#lab">DevOps Lab</a> ·
  <a href="#aws">AWS</a>
</p>

<a id="play"></a>

## Перша партія

<img src="docs/italian.gif" align="right" width="32%" alt="Анімація всіх ходів Італійської партії з тренажера">

Вибери **Італійську партію** й зіграй `e4`. Після відповіді `…e5` виведи коня на `f3`. Коли чорні захистять пішака конем на `c6`, спробуй знайти поле, з якого твій слон атакуватиме `f7`.

- **Вивчення** показує хід і пояснює ідею. Кнопка «Підказка» малює стрілку.
- **Практика** приховує відповідь. Переміщуй фігури мишкою або вибери по черзі два поля.
- **Прогрес** рахує завершені лінії та проходження практики без помилок і підказок. Результати зберігаються в цьому браузері.

<br clear="right">

## Бібліотека

| За білих | За чорних |
| --- | --- |
| ![Рим](web/public/scene0.webp) **Італійська партія** · Слон на c4 і тиск на f7 | ![Сицилія](web/public/scene3.webp) **Сицилійський захист** · Контроль d4 з флангу |
| ![Гранада](web/public/scene1.webp) **Іспанська партія** · Напад на захисника e5 | ![Париж](web/public/scene4.webp) **Французький захист** · Підрив центру ходом c5 |
| ![Единбург](web/public/scene2.webp) **Шотландська партія** · Ранній прорив d4 | ![Відень](web/public/scene5.webp) **Захист Каро-Канн** · Розвиток слона перед ходом e6 |

У кожному дебюті є одна навчальна лінія з шістьма ходами гравця. Суперник відповідає за сценарієм. Якщо зіграєш інше легальне продовження, тренажер запропонує повернутися до лінії.

<a id="start"></a>

## Швидкий старт

З кореня репозиторію виконай одну команду з установленим Docker Compose.

```bash
docker compose up --build
```

Відкрий [тренажер на localhost](http://localhost:8080/). Під час збірки Node.js тестує дебюти й збирає React. У фінальному образі Python віддає готові файли та обслуговує `/health` і `/info`.

<details>
<summary><strong>Локальний запуск із Node.js 22 та Python 3.13</strong></summary>

```bash
npm --prefix web ci
npm --prefix web run build
python3 app.py
```

Після змін у `web/src` або `web/public` знову запусти збірку й онови сторінку. Порт і середовище можна задати через `PORT=9000 APP_ENV=dev python3 app.py`.

</details>

<details>
<summary><strong>Тести та перевірка сервера</strong></summary>

Після локальної збірки запусти тести. Для двох останніх команд сервер має працювати.

```bash
npm --prefix web test
python3 -m unittest discover -s tests -v
curl -fsS http://localhost:8080/health
curl -fsS http://localhost:8080/info
```

</details>

<a id="lab"></a>

## DevOps Lab

**Frontend** · [React](web/src/App.jsx) керує уроками й прогресом. [Дошка](web/src/Board.jsx) обробляє кліки та перетягування. [Лінії дебютів](web/src/openings.js) записані в шаховій нотації, а chess.js перевіряє ходи. [Ліцензії та автори](web/public/credits.txt).

**Backend** · [Python](app.py) слухає порт `8080`. Запит `GET /health` повертає `{"status": "ok"}`. Запит `GET /info` показує значення `APP_ENV`, за замовчуванням `local`.

**CI** · [GitHub Actions](.github/workflows/ci.yml) перевіряє React, Python і Docker build на push та pull request. Після успішної перевірки push у `main` публікує образ у GHCR із тегом коміту.

**CD на EC2** · Таймер systemd перевіряє `main` приблизно щохвилини, поки EC2 працює. Скрипт збирає образ на сервері та перезапускає Docker-контейнер `devops-app` незалежно від результату GitHub Actions.

**Kubernetes** · [Deployment](k8s/deployment.yaml) фіксує версію за SHA. Щоб побачити новий сайт у k3s, дочекайся публікації образу в GHCR, онови тег `image` у маніфесті й застосуй його на EC2 з кореня репозиторію.

```bash
sudo kubectl apply -f k8s/deployment.yaml
sudo kubectl rollout status deployment/playground
sudo kubectl get pods -l app=playground
```

**Моніторинг** · [Окремий Compose](compose.monitoring.yaml) запускає Grafana, Prometheus і Node Exporter. Цей стек має власні налаштування мережі та томів. Для тренування в браузері достатньо сервісу `app`.

<a id="aws"></a>

<details>
<summary><strong>AWS · Terraform, EC2 і systemd</strong></summary>

## AWS-інфраструктура

`terraform/main.tf` описує одну EC2 `t3.micro` з Amazon Linux 2023 у регіоні `eu-north-1`. Terraform знаходить стандартну VPC, підмережу й актуальний AMI, створює security group з відкритим портом `8080` і прикріплює роль для Session Manager. Порт SSH `22` не відкривається. Для повторного використання конфігурації потрібен AWS-акаунт із відповідними дозволами та налаштований AWS CLI.

```bash
cd terraform
terraform init
terraform fmt -check
terraform validate
terraform plan
```

`terraform plan` показує зміни; `terraform apply` створює або змінює ресурси AWS. Уже створену EC2 можна запускати й зупиняти через AWS Console або команди `aws ec2 start-instances` / `aws ec2 stop-instances`.

Після зупинки й повторного запуску EC2 отримує нову публічну IP-адресу. Поточну адресу можна знайти в AWS Console. Terraform state зберігається локально в `terraform/terraform.tfstate` і виключений з Git. Його потрібно зберігати, поки Terraform керує створеними ресурсами.

Перед створенням ресурсів варто налаштувати AWS Budget. Бюджет надсилає **сповіщення**, але не зупиняє ресурси автоматично. Зупинена EC2 не нараховує плату за обчислення, проте диск EBS продовжує зберігатися й може коштувати грошей.

## Автоматичне оновлення EC2

Поточні systemd-файли розраховані на розташування репозиторію `/home/ssm-user/devops` і користувача `ssm-user`. Для іншого шляху або користувача потрібно змінити `WorkingDirectory`, `ExecStart` і `User` у service-файлі.

За оновлення відповідають ці файли.

- `scripts/check-for-updates.sh` порівнює локальний коміт з `main` на GitHub.
- `scripts/deploy.sh` підтягує код, збирає Docker-образ, перезапускає контейнер `devops-app` і чекає відповіді `/health`.
- `systemd/devops-playground-update.service` запускає перевірку від `ssm-user`.
- `systemd/devops-playground-update.timer` повторює перевірку приблизно щохвилини та вмикається після старту EC2.

Команди для перевірки таймера й останнього деплою в Session Manager

```bash
systemctl status devops-playground-update.timer --no-pager
sudo journalctl -u devops-playground-update.service -n 40 --no-pager
sudo docker ps
curl http://localhost:8080/health
```

Ручне оновлення контейнера на EC2

```bash
cd /home/ssm-user/devops
./scripts/deploy.sh
```

Скрипти й systemd-файли зберігаються в Git, але встановлені unit-файли в `/etc/systemd/system/` живуть на самій EC2. Якщо Terraform створить **нову** машину замість поточної, Docker і таймер на ній потрібно буде налаштувати знову.


</details>

<p align="center"><img src="docs/nap.gif" width="360" alt="Кіт дрімає біля шахівниці"></p>
<p align="center"><em>Ще одну лінію — і спати.</em></p>
