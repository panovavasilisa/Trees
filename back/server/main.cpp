#define _WIN32_WINNT 0x0A00
#include <iostream>
#include <string>
#include <cstdlib>
#include <ctime>
#include "../httplib.h"
#include "../AVL/main.cpp"
#include "../Treap/main.cpp"
#include "../Splay/main.cpp"
#include "../RB/main.cpp"
#include "../B/main.cpp"
using namespace std;

void sendTree(const httplib::Request& req, httplib::Response& res, AVLNS::AVL& avl, TreapNS::Node* treapRoot, SPLAYNS::Splay& splay, RBNS::RB& rb, BNS::B& btree) {
    res.set_header("Access-Control-Allow-Origin", "*");
    string type = req.has_param("type") ? req.get_param_value("type") : "AVL";
    if (type == "Treap") {
        res.set_content(TreapNS::toJSON(treapRoot), "application/json");
    } else if (type == "Splay") {
        res.set_content(splay.ToJSON(), "application/json");
    } else if (type == "RB") {
        res.set_content(rb.ToJSON(), "application/json");
    } else if (type == "B-Tree") {
        res.set_content(btree.ToJSON(), "application/json");
    } else {
        res.set_content(avl.ToJSON(), "application/json");
    }
}

int main() {
    srand(time(nullptr));
    AVLNS::AVL avl;
    TreapNS::Node* treapRoot = nullptr;
    SPLAYNS::Splay splay;
    RBNS::RB rb;
    BNS::B btree;
    httplib::Server svr;

    svr.Get("/tree", [&](const httplib::Request& req, httplib::Response& res) {
        sendTree(req, res, avl, treapRoot, splay, rb, btree);
    });

    svr.Get("/insert", [&](const httplib::Request& req, httplib::Response& res) {
        if (req.has_param("key")) {
            int k = stoi(req.get_param_value("key"));
            avl.Insert(k);
            if (!TreapNS::contains(treapRoot, k)) {
                treapRoot = TreapNS::insert(treapRoot, k);
            }
            splay.Insert(k);
            rb.Insert(k);
            btree.Insert(k);
        }
        sendTree(req, res, avl, treapRoot, splay, rb, btree);
    });

    svr.Get("/delete", [&](const httplib::Request& req, httplib::Response& res) {
        if (req.has_param("key")) {
            int k = stoi(req.get_param_value("key"));
            avl.Delete(k);
            treapRoot = TreapNS::erase(treapRoot, k);
            splay.Delete(k);
            rb.Delete(k);
            btree.Delete(k);
        }
        sendTree(req, res, avl, treapRoot, splay, rb, btree);
    });

    svr.Get("/random", [&](const httplib::Request& req, httplib::Response& res) {
        int n = req.has_param("n") ? stoi(req.get_param_value("n")) : 1;
        for (int i = 0; i < n; ++i) {
            int k = rand() % 10001;
            avl.Insert(k);
            if (!TreapNS::contains(treapRoot, k)) {
                treapRoot = TreapNS::insert(treapRoot, k);
            }
            splay.Insert(k);
            rb.Insert(k);
            btree.Insert(k);
        }
        sendTree(req, res, avl, treapRoot, splay, rb, btree);
    });

    svr.Get("/clear", [&](const httplib::Request& req, httplib::Response& res) {
        avl.Clear();
        TreapNS::clear(treapRoot);
        splay.Clear();
        rb.Clear();
        btree.Clear();
        sendTree(req, res, avl, treapRoot, splay, rb, btree);
    });

    cout << "Server started at http://localhost:8080\n";
    svr.listen("0.0.0.0", 8080);
    return 0;
}
