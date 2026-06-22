/*
 * auth.js — user authentication system
 *
 * i built this after realizing i couldn't just let anyone
 * walk into the OS. the password hashing is simple (not
 * crypto-secure) because this runs entirely in the browser
 * and there's no server to send passwords to anyway.
 *
 * the hash function (line 170) is a simplified DJB2 variant.
 * learned about hash functions from a computerphile video.
 *
 * sessions are stored in sessionStorage so closing the tab
 * logs you out, but refreshing the page keeps you in.
 * localStorage would persist forever which seemed wrong.
 *
 * TODO: add keychain/credential management API integration
 */

class Auth {
    constructor() {
        this.currentUser = null;
        this.ready = false;
        this.users = [];
    }

    async init() {
        var data = localStorage.getItem('avenix_users') || localStorage.getItem('nullos_users');
        if (data) {
            try {
                this.users = JSON.parse(data);
            } catch(e) {
                console.warn('user data corrupted, resetting');
                this.users = [];
            }
        } else {
            this.users = [];
        }
        this.currentUser = null;
        this.ready = true;
    }

    _save() {
        localStorage.setItem('avenix_users', JSON.stringify(this.users));
    }

    getUsers() {
        var self = this;
        return this.users.map(function(u) {
            return {
                username: u.username,
                avatar: u.avatar,
                isGuest: u.isGuest
            };
        });
    }

    hasUsers() {
        return this.users.length > 0;
    }

    createUser(username, password) {
        if (!username || username.length < 2) {
            throw new Error('Username must be at least 2 characters');
        }
        if (!password || password.length < 3) {
            throw new Error('Password must be at least 3 characters');
        }

        // check for duplicate usernames
        var found = false;
        for (var i = 0; i < this.users.length; i++) {
            if (this.users[i].username === username) {
                found = true;
                break;
            }
        }
        if (found) {
            throw new Error('Username already exists');
        }

        var user = {
            username: username,
            password: this._hash(password),
            avatar: this._randomAvatar(),
            isGuest: false,
            createdAt: Date.now(),
            settings: {}
        };
        this.users.push(user);
        this._save();
        return {
            username: user.username,
            avatar: user.avatar,
            isGuest: false
        };
    }

    login(username, password) {
        var foundUser = null;
        for (var i = 0; i < this.users.length; i++) {
            if (this.users[i].username === username) {
                foundUser = this.users[i];
                break;
            }
        }
        if (!foundUser) {
            throw new Error('User not found');
        }

        var hashed = this._hash(password);
        if (foundUser.password !== hashed) {
            throw new Error('Incorrect password');
        }

        this.currentUser = foundUser;
        this._saveSession();
        return {
            username: foundUser.username,
            avatar: foundUser.avatar,
            isGuest: false
        };
    }

    guestLogin() {
        var guest = {
            username: 'Guest_' + Math.random().toString(36).slice(2,6),
            password: '',
            avatar: 'fas fa-user-astronaut',
            isGuest: true,
            createdAt: Date.now(),
            settings: {}
        };
        this.currentUser = guest;
        return {
            username: guest.username,
            avatar: guest.avatar,
            isGuest: true
        };
    }

    logout() {
        this.currentUser = null;
        sessionStorage.removeItem('avenix_session');
        sessionStorage.removeItem('nullos_session');
    }

    _saveSession() {
        sessionStorage.setItem('avenix_session', JSON.stringify({
            username: this.currentUser.username
        }));
    }

    restoreSession() {
        var data = sessionStorage.getItem('avenix_session') || sessionStorage.getItem('nullos_session');
        if (!data) return null;

        try {
            var parsed = JSON.parse(data);
            var username = parsed.username;
            for (var i = 0; i < this.users.length; i++) {
                if (this.users[i].username === username) {
                    this.currentUser = this.users[i];
                    return {
                        username: this.users[i].username,
                        avatar: this.users[i].avatar,
                        isGuest: false
                    };
                }
            }
        } catch(e) {}
        return null;
    }

    /*
     * simple hash function — NOT cryptographically secure!
     * this is a DJB2-style string hash i learned about from
     * a youtube video. for a browser-only OS demo it's fine.
     * if this was a real app i'd use bcrypt or argon2.
     */
    _hash(str) {
        var hash = 0;
        for (var i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
        }
        return 'h' + Math.abs(hash).toString(36);
    }

    _randomAvatar() {
        var icons = [
            'fas fa-user',
            'fas fa-user-astronaut',
            'fas fa-user-ninja',
            'fas fa-user-secret',
            'fas fa-user-tie',
            'fas fa-user-graduate',
            'fas fa-user-md',
            'fas fa-user-crown'
        ];
        return icons[Math.floor(Math.random() * icons.length)];
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isLoggedIn() {
        return !!(this.currentUser);
    }
}

window.auth = new Auth();
