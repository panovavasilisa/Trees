#pragma once
#include <iostream>
#include <string>
#include <utility>
using namespace std;

namespace SPLAYNS {

struct Node {
    int key;
    Node* left;
    Node* right;
    Node* parent;

    Node(int key) : key(key), left(nullptr), right(nullptr), parent(nullptr) {}
};

void set_par(Node* ch, Node* par) {
    if (ch) {
        ch->parent = par;
    }
}

void keep_par(Node* v) {
    set_par(v->left, v);
    set_par(v->right, v);
}

class Splay {
  public:
    Splay() = default;
    ~Splay() { Clear(); }

    void Insert(int v) {
        root = Insert(root, v);
    }

    void Delete(int v) {
        root = DeleteNode(root, v);
    }

    void Clear() {
        ClearNode(root);
        root = nullptr;
    }

    string ToJSON() {
        return NodeToJSON(root);
    }

  private:
    Node* root = nullptr;

    void ClearNode(Node* p) {
        if (!p) return;
        ClearNode(p->left);
        ClearNode(p->right);
        delete p;
    }

    string NodeToJSON(Node* p) {
        if (!p) return "null";
        return "{\"key\":" + to_string(p->key) +
                ",\"left\":" + NodeToJSON(p->left) +
                ",\"right\":" + NodeToJSON(p->right) + "}";
    }

    void rotate(Node* par, Node* v) {
        Node* gpar = par->parent;
        if (gpar) {
            if (gpar->left == par) gpar->left = v;
            else gpar->right = v;
        }
        if (par->left == v) {
            par->left = v->right;
            v->right = par;
        } else {
            par->right = v->left;
            v->left = par;
        }
        keep_par(v);
        keep_par(par);
        v->parent = gpar;
    }

    Node* splay(Node* v) {
        if (!v) return nullptr;
        while (v->parent) {
            Node* par = v->parent;
            Node* gpar = par->parent;
            if (!gpar) {
                // Zig
                rotate(par, v);
            } else if ((gpar->left == par) == (par->left == v)) {
                // Zig-Zig
                rotate(gpar, par);
                rotate(par, v);
            } else {
                // Zig-Zag
                rotate(par, v);
                rotate(gpar, v);
            }
        }
        return v;
    }

    Node* find(Node* p, int x) {
        if (!p) return nullptr;
        Node* cur = p;
        Node* last = p;
        while (cur) {
            last = cur;
            if (x == cur->key) break;
            if (x < cur->key) cur = cur->left;
            else cur = cur->right;
        }
        return splay(last);
    }

    pair<Node*, Node*> split(Node* p, int key) {
        if (!p) return {nullptr, nullptr};
        p = find(p, key);
        if (p->key == key) {
            Node* l = p->left;
            Node* r = p->right;
            set_par(l, nullptr);
            set_par(r, nullptr);
            delete p;
            return {l, r};
        }
        if (p->key < key) {
            Node* r = p->right;
            p->right = nullptr;
            set_par(r, nullptr);
            return {p, r};
        } else {
            Node* l = p->left;
            p->left = nullptr;
            set_par(l, nullptr);
            return {l, p};
        }
    }

    Node* merge(Node* l, Node* r) {
        if (!l) return r;
        if (!r) return l;
        r = find(r, l->key);
        r->left = l;
        l->parent = r;
        return r;
    }

    Node* Insert(Node* p, int k) {
        auto [l, r] = split(p, k);
        Node* res = new Node(k);
        res->left = l;
        res->right = r;
        keep_par(res);
        return res;
    }

    Node* DeleteNode(Node* p, int k) {
        if (!p) return nullptr;
        p = find(p, k);
        if (p->key != k) return p;
        Node* l = p->left;
        Node* r = p->right;
        set_par(l, nullptr);
        set_par(r, nullptr);
        delete p;
        return merge(l, r);
    }
};

}
