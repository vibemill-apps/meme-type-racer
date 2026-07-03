import os
import sqlite3
from flask import Flask, render_template, request, jsonify, g

app = Flask(__name__)
app.secret_key = os.urandom(24)

DATABASE = 'leaderboard.db'

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(exception):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    with app.app_context():
        db = get_db()
        db.execute('''
            CREATE TABLE IF NOT EXISTS scores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                wpm REAL NOT NULL,
                accuracy REAL NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        db.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/score', methods=['POST'])
def submit_score():
    data = request.get_json()
    name = data.get('name', 'AAA')[:3].upper()
    wpm = data.get('wpm', 0)
    accuracy = data.get('accuracy', 0)
    if not name or not wpm or not accuracy:
        return jsonify({'error': 'Invalid data'}), 400
    db = get_db()
    db.execute('INSERT INTO scores (name, wpm, accuracy) VALUES (?, ?, ?)',
               (name, wpm, accuracy))
    db.commit()
    return jsonify({'status': 'ok'})

@app.route('/leaderboard')
def leaderboard():
    db = get_db()
    rows = db.execute('SELECT name, wpm, accuracy, timestamp FROM scores ORDER BY wpm DESC, accuracy DESC LIMIT 10').fetchall()
    return jsonify([dict(row) for row in rows])

if __name__ == '__main__':
    init_db()
    app.run(debug=True)
