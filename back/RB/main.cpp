#pragma once
#include <iostream>
#include <string>
using namespace std;

namespace RBNS {

enum Color { RED, BLACK };

struct Node {
    int key;
    Color color;
    Node* left;
    Node* right;
    Node* parent;

    Node(int key, Color color, Node* left, Node* right, Node* parent) :
        key(key), color(color), left(left), right(right), parent(parent) {}
};

class RB {
  public:
    RB() {
        nil = new Node(0, BLACK, nullptr, nullptr, nullptr);
        nil->left = nil;
        nil->right = nil;
        nil->parent = nil;
        root = nil;
    }

    ~RB() {
        Clear();
        delete nil;
    }

    void Insert(int key) {
        Node* p = root;
        Node* q = nil;
        while (p != nil) {
            q = p;
            if (key == p->key) return;
            if (p->key < key) {
                p = p->right;
            } else {
                p = p->left;
            }
        }
        Node* t = new Node(key, RED, nil, nil, q);
        if (q == nil) {
            root = t;
        } else if (q->key < t->key) {
            q->right = t;
        } else {
            q->left = t;
        }
        fixInsertion(t);
    }

    void Delete(int key) {
        Node* p = root;
        while (p != nil && p->key != key) {
            if (p->key < key) {
                p = p->right;
            } else {
                p = p->left;
            }
        }
        if (p == nil) return;

        Node* y = p;
        Node* q = nil;
        Color y_orig_color = y->color;

        if (p->left == nil) {
            q = p->right;
            transplant(p, p->right);
        } else if (p->right == nil) {
            q = p->left;
            transplant(p, p->left);
        } else {
            y = minNode(p->right);
            y_orig_color = y->color;
            q = y->right;
            if (y->parent == p) {
                q->parent = y;
            } else {
                transplant(y, y->right);
                y->right = p->right;
                y->right->parent = y;
            }
            transplant(p, y);
            y->left = p->left;
            y->left->parent = y;
            y->color = p->color;
        }
        delete p;
        if (y_orig_color == BLACK) {
            fixDeleting(q);
        }
    }

    void Clear() {
        ClearNode(root);
        root = nil;
    }

    string ToJSON() {
        return NodeToJSON(root);
    }

  private:
    Node* root;
    Node* nil;

    void ClearNode(Node* p) {
        if (p == nil) return;
        ClearNode(p->left);
        ClearNode(p->right);
        delete p;
    }

    string NodeToJSON(Node* p) {
        if (p == nil) return "null";
        string c = (p->color == RED) ? "\"red\"" : "\"black\"";
        return "{\"key\":" + to_string(p->key) +
                ",\"color\":" + c +
                ",\"left\":" + NodeToJSON(p->left) +
                ",\"right\":" + NodeToJSON(p->right) + "}";
    }

    Node* minNode(Node* n) {
        while (n->left != nil) {
            n = n->left;
        }
        return n;
    }

    void transplant(Node* u, Node* v) {
        if (u->parent == nil) {
            root = v;
        } else if (u == u->parent->left) {
            u->parent->left = v;
        } else {
            u->parent->right = v;
        }
        v->parent = u->parent;
    }

    void leftRotate(Node* x) {
        Node* y = x->right;
        x->right = y->left;
        if (y->left != nil) {
            y->left->parent = x;
        }
        y->parent = x->parent;
        if (x->parent == nil) {
            root = y;
        } else if (x == x->parent->left) {
            x->parent->left = y;
        } else {
            x->parent->right = y;
        }
        y->left = x;
        x->parent = y;
    }

    void rightRotate(Node* y) {
        Node* x = y->left;
        y->left = x->right;
        if (x->right != nil) {
            x->right->parent = y;
        }
        x->parent = y->parent;
        if (y->parent == nil) {
            root = x;
        } else if (y == y->parent->right) {
            y->parent->right = x;
        } else {
            y->parent->left = x;
        }
        x->right = y;
        y->parent = x;
    }

    void fixInsertion(Node* t) {
        while (t->parent->color == RED) {
            if (t->parent == t->parent->parent->left) {
                Node* uncle = t->parent->parent->right;
                if (uncle->color == RED) {
                    t->parent->color = BLACK;
                    uncle->color = BLACK;
                    t->parent->parent->color = RED;
                    t = t->parent->parent;
                } else {
                    if (t == t->parent->right) {
                        t = t->parent;
                        leftRotate(t);
                    }
                    t->parent->color = BLACK;
                    t->parent->parent->color = RED;
                    rightRotate(t->parent->parent);
                }
            } else {
                Node* uncle = t->parent->parent->left;
                if (uncle->color == RED) {
                    t->parent->color = BLACK;
                    uncle->color = BLACK;
                    t->parent->parent->color = RED;
                    t = t->parent->parent;
                } else {
                    if (t == t->parent->left) {
                        t = t->parent;
                        rightRotate(t);
                    }
                    t->parent->color = BLACK;
                    t->parent->parent->color = RED;
                    leftRotate(t->parent->parent);
                }
            }
        }
        root->color = BLACK;
    }

    void fixDeleting(Node* p) {
        while (p != root && p->color == BLACK) {
            if (p == p->parent->left) {
                Node* brother = p->parent->right;
                if (brother->color == RED) {
                    brother->color = BLACK;
                    p->parent->color = RED;
                    leftRotate(p->parent);
                    brother = p->parent->right;
                }
                if (brother->left->color == BLACK && brother->right->color == BLACK) {
                    brother->color = RED;
                    p = p->parent;
                } else {
                    if (brother->right->color == BLACK) {
                        brother->left->color = BLACK;
                        brother->color = RED;
                        rightRotate(brother);
                        brother = p->parent->right;
                    }
                    brother->color = p->parent->color;
                    p->parent->color = BLACK;
                    brother->right->color = BLACK;
                    leftRotate(p->parent);
                    p = root;
                }
            } else {
                Node* brother = p->parent->left;
                if (brother->color == RED) {
                    brother->color = BLACK;
                    p->parent->color = RED;
                    rightRotate(p->parent);
                    brother = p->parent->left;
                }
                if (brother->right->color == BLACK && brother->left->color == BLACK) {
                    brother->color = RED;
                    p = p->parent;
                } else {
                    if (brother->left->color == BLACK) {
                        brother->right->color = BLACK;
                        brother->color = RED;
                        leftRotate(brother);
                        brother = p->parent->left;
                    }
                    brother->color = p->parent->color;
                    p->parent->color = BLACK;
                    brother->left->color = BLACK;
                    rightRotate(p->parent);
                    p = root;
                }
            }
        }
        p->color = BLACK;
    }
};

}
